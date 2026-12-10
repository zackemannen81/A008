import type { KnowledgeNamespaceSnapshot } from "./sqlite-store.js";
import type { EntityRegistry, SlotRegistry } from "./registry.js";
import { entitySlug } from "./registry.js";
import { asEntityId } from "./ids.js";
import type { KnowledgeState } from "./state.js";
import type { EvidenceStore } from "./evidence.js";
import type { ClaimEntityReferenceStore } from "./entity-references.js";
import type { KnowledgeLabelStore } from "./labels.js";
import type { EvidenceLifecycleStore } from "./lifecycle.js";
import type { RelationIndex } from "./expand.js";
import { associationKey } from "./association-lifecycle.js";

export interface PersistenceOwners {
  entities: EntityRegistry;
  slots: SlotRegistry;
  state: KnowledgeState;
  evidence: EvidenceStore;
  entityReferences: ClaimEntityReferenceStore;
  labels: KnowledgeLabelStore;
  lifecycle: EvidenceLifecycleStore;
  relations: RelationIndex;
}

const present = <T>(value: T | undefined): T[] =>
  value === undefined ? [] : [value];

/** Fixed selection captured before a mutation, read again after it. Domain methods
 * remain the only validators/mutators. Hydration is an explicit bulk operation. */
export function selectMutation(
  owners: PersistenceOwners,
  owner: keyof PersistenceOwners,
  method: string,
  args: unknown[],
): (() => KnowledgeNamespaceSnapshot) | undefined {
  if (method === "hydrate") return undefined;
  const first = args[0];
  let read: () => Partial<KnowledgeNamespaceSnapshot>;
  switch (owner) {
    case "entities": {
      const id =
        method === "ensure"
          ? (owners.entities.findByIdentity(first as string)?.id ??
            asEntityId(entitySlug(first as string)))
          : (first as Parameters<EntityRegistry["register"]>[0]).id;
      read = () => ({ entities: present(owners.entities.get(id)) });
      break;
    }
    case "slots": {
      const ref =
        method === "register"
          ? (first as Parameters<SlotRegistry["register"]>[0]).ref
          : (first as Parameters<SlotRegistry["widenToSet"]>[0]);
      read = () => ({ slots: present(owners.slots.get(ref)) });
      break;
    }
    case "evidence": {
      const evidence = owners.evidence;
      switch (method) {
        case "addArtifact": {
          const id = (first as Parameters<EvidenceStore["addArtifact"]>[0]).id;
          read = () => ({ artifacts: present(evidence.getArtifact(id)) });
          break;
        }
        case "addUtterance": {
          const id = (first as Parameters<EvidenceStore["addUtterance"]>[0]).id;
          read = () => ({ utterances: present(evidence.getUtterance(id)) });
          break;
        }
        case "addProvenance": {
          const id = (first as Parameters<EvidenceStore["addProvenance"]>[0])
            .id;
          read = () => ({ provenance: present(evidence.getProvenance(id)) });
          break;
        }
        case "recordClaim": {
          const input = first as Parameters<EvidenceStore["recordClaim"]>[0];
          read = () => ({
            claims: present(evidence.getClaim(input.id)),
            provenance:
              input.derivedFrom.kind === "utterance"
                ? present(evidence.getProvenance(input.provenanceId))
                : [],
          });
          break;
        }
        case "applyAcceptance": {
          const id = first as Parameters<EvidenceStore["applyAcceptance"]>[0];
          read = () => ({ claims: present(evidence.getClaim(id)) });
          break;
        }
        default:
          throw new Error(`Unknown evidence mutation: ${method}`);
      }
      break;
    }
    case "entityReferences": {
      const id = (first as string).trim();
      read = () => ({ entityReferences: owners.entityReferences.forClaim(id) });
      break;
    }
    case "labels": {
      const id = (
        first as Parameters<KnowledgeLabelStore["attach"]>[0]
      ).recordId.trim();
      read = () => ({ labels: present(owners.labels.get(id)) });
      break;
    }
    case "lifecycle": {
      const life = owners.lifecycle;
      const cursor = life.persistenceCursor();
      const receipt =
        method === "reinforceOccurrence"
          ? (first as Parameters<
              EvidenceLifecycleStore["reinforceOccurrence"]
            >[0])
          : undefined;
      const ids =
        method === "attach"
          ? [
              (
                first as Parameters<EvidenceLifecycleStore["attach"]>[0]
              ).evidenceId.trim(),
            ]
          : receipt
            ? [receipt.evidenceId]
            : (first as Parameters<EvidenceLifecycleStore["decay"]>[0])
                .evidenceIds;
      read = () => ({ lifecycle: life.persistenceSlice(ids, cursor, receipt) });
      break;
    }
    case "state": {
      const state = owners.state;
      const selection: {
        slot?: Parameters<KnowledgeState["history"]>[0];
        claimIds: string[];
        eventIds: string[];
      } = { claimIds: [], eventIds: [] };
      if (method === "recordClaim")
        selection.claimIds.push(
          (first as Parameters<KnowledgeState["recordClaim"]>[0]).id,
        );
      else if (method === "recordEvent")
        selection.eventIds.push(
          (first as Parameters<KnowledgeState["recordEvent"]>[0]).id,
        );
      else if (method === "setClaimStatus")
        selection.claimIds.push(first as string);
      else {
        const decision = first as Parameters<
          KnowledgeState["applyConflict"]
        >[0];
        selection.slot = decision.slot;
        selection.claimIds.push(
          decision.proposal.id,
          ...decision.competingClaimIds,
          ...state.history(decision.slot).map((binding) => binding.claimId),
        );
        if (decision.proposal.retractsClaimId !== undefined)
          selection.claimIds.push(decision.proposal.retractsClaimId);
      }
      const cursor = state.persistenceCursor(selection.slot);
      read = () => ({ state: state.persistenceSlice(selection, cursor) });
      break;
    }
    case "relations": {
      const relations = owners.relations;
      if (method === "link")
        read = () => ({ relations: relations.linksFrom(first as string) });
      else {
        const key =
          method === "establishAssociation"
            ? associationKey(
                first as Parameters<RelationIndex["establishAssociation"]>[0],
              )
            : (first as string);
        const occurrence =
          method === "establishAssociation"
            ? (args[1] as Parameters<RelationIndex["establishAssociation"]>[1])
                .occurrenceId
            : undefined;
        const cursor = relations.associationPersistenceCursor();
        read = () => ({
          associations: relations.associationPersistenceSlice(
            key,
            occurrence,
            cursor,
          ),
        });
      }
      break;
    }
  }
  return () => ({
    entities: [],
    slots: [],
    state: {
      bindings: [],
      claims: [],
      events: [],
      transitions: [],
      corrections: [],
      contestedSlotKeys: [],
    },
    stateNextTransition: owners.state.transitionSequence(),
    artifacts: [],
    utterances: [],
    claims: [],
    provenance: [],
    entityReferences: [],
    labels: [],
    lifecycle: { records: [], transitions: [], receipts: [] },
    lifecycleNextTransition: owners.lifecycle.transitionSequence(),
    relations: [],
    ...read(),
  });
}
