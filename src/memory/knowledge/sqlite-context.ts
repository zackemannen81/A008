import { selectMutation, type PersistenceOwners } from "./sqlite-selection.js";
import { captureSnapshot, loadSnapshot } from "./knowledge-transaction.js";
import type { Database as BetterSqliteDatabase } from "better-sqlite3";
import type { ProjectId } from "../../identity/types.js";
import { EvidenceStore } from "./evidence.js";
import { ClaimEntityReferenceStore } from "./entity-references.js";
import { RelationIndex } from "./expand.js";
import { KnowledgeLabelStore } from "./labels.js";
import { EvidenceLifecycleStore } from "./lifecycle.js";
import { EntityRegistry, SlotRegistry } from "./registry.js";
import type { KnowledgeReadContext } from "./read-types.js";
import { KnowledgeState } from "./state.js";
import {
  SqliteKnowledgeStore,
  type KnowledgeNamespaceSnapshot,
} from "./sqlite-store.js";

export interface SqliteKnowledgeContextOptions {
  readonly filename: string;
  readonly projectId: ProjectId;
  readonly database?: BetterSqliteDatabase;
  readonly migrateV0?: boolean;
  readonly clock?: () => string;
}

export interface SqliteKnowledgeContextHandle {
  readonly context: KnowledgeReadContext;
  readonly store: SqliteKnowledgeStore;
  persist(): void;
  reload(): void;
  close(): void;
}

const DEFAULT_PROJECT_ID =
  "A008_v1_project_40000000-0000-4000-8000-000000000028" as ProjectId;

export function sqliteKnowledgeTestProjectId(): ProjectId {
  return DEFAULT_PROJECT_ID;
}

export function createSqliteKnowledgeContext(
  options: SqliteKnowledgeContextOptions,
): SqliteKnowledgeContextHandle {
  const store = new SqliteKnowledgeStore({
    ...(options.clock === undefined ? {} : { clock: options.clock }),
    filename: options.filename,
    projectId: options.projectId,
    ...(options.database === undefined ? {} : { database: options.database }),
  });
  if (options.migrateV0 !== false) {
    store.migrateV0SupersedeChains();
  }

  const entities = new EntityRegistry();
  const slots = new SlotRegistry();
  const state = new KnowledgeState();
  const evidence = new EvidenceStore();
  const entityReferences = new ClaimEntityReferenceStore();
  const labels = new KnowledgeLabelStore();
  const lifecycle = new EvidenceLifecycleStore(options.clock);
  const relations = new RelationIndex();

  const owners: PersistenceOwners = {
    entities,
    slots,
    state,
    evidence,
    entityReferences,
    labels,
    lifecycle,
    relations,
  };
  let pending: {
    before: KnowledgeNamespaceSnapshot;
    after: KnowledgeNamespaceSnapshot;
  }[] = [];
  let bulk = false;
  let stagedRegistryHydration = false;
  let loadedRevision = "";
  let auditSequences = new Map<string, number>();
  const hydrate = (): void => {
    const snapshot = store.load();
    loadSnapshot(
      {
        entities,
        slots,
        state,
        evidence,
        entityReferences,
        labels,
        lifecycle,
        relations,
      },
      snapshot,
    );
    auditSequences = store.auditSequences();
    stagedRegistryHydration = false;
    loadedRevision = store.revision();
  };
  try {
    hydrate();
  } catch (error) {
    store.close();
    throw error;
  }

  let persistEnabled = false;
  const persist = (): void => {
    if (!persistEnabled) {
      return;
    }
    let lockedRevision = loadedRevision;
    store.atomic(() => {
      if (loadedRevision !== store.revision())
        throw new Error(
          "Knowledge changed before explicit persist; reload before retrying",
        );
      store.updateNamespace(store.load(), captureSnapshot(inner));
      auditSequences = store.auditSequences();
      stagedRegistryHydration = false;
      lockedRevision = store.revision();
    });
    loadedRevision = store.revisionAfterCommit(lockedRevision);
  };

  const atomic = <T>(operation: () => T): T => {
    if (!persistEnabled) return operation();
    let lockedRevision = loadedRevision;
    const result = store.atomic(() => {
      persistEnabled = false;
      try {
        if (loadedRevision !== store.revision()) hydrate();
        pending = [];
        // A direct registry hydrate is explicitly staged, not yet durable.
        // Preserve that historical staging contract until persist/reload.
        bulk = stagedRegistryHydration;
        const stagedBefore = bulk ? captureSnapshot(inner) : undefined;
        const result = operation();
        if (bulk) {
          store.updateNamespace(
            stagedBefore ?? store.load(),
            captureSnapshot(inner),
          );
          auditSequences = store.auditSequences();
        } else auditSequences = store.updateSlices(pending, auditSequences);
        lockedRevision = store.revision();
        return result;
      } finally {
        pending = [];
        persistEnabled = true;
      }
    });
    // FTS can flush shadow-table writes at COMMIT. Record our revision only
    // after those writes, so the next operation does not reload its own state.
    loadedRevision = store.revisionAfterCommit(lockedRevision);
    return result;
  };
  const safeAtomic = <T>(operation: () => T): T => {
    if (!persistEnabled) return operation();
    try {
      return atomic(operation);
    } catch (error) {
      hydrate();
      throw error;
    }
  };
  const wrap = <K extends keyof PersistenceOwners>(
    owner: K,
    methods: readonly string[],
  ): PersistenceOwners[K] =>
    persisting(
      owners[owner],
      (method, args, operation) => {
        // Registry hydration historically stages memory only outside atomic/persist.
        if (
          method === "hydrate" &&
          (owner === "entities" || owner === "slots") &&
          persistEnabled
        ) {
          stagedRegistryHydration = true;
          return operation();
        }
        return safeAtomic(() => {
          let selection: (() => KnowledgeNamespaceSnapshot) | undefined;
          let before: KnowledgeNamespaceSnapshot | undefined;
          if (!bulk) {
            try {
              selection = selectMutation(owners, owner, method, args);
              before = selection?.();
            } catch {
              // Invalid caller input must be rejected by the original owner with
              // its original error, not by persistence selection.
            }
            if (!selection || !before) bulk = true;
          }
          try {
            return operation();
          } finally {
            if (!bulk && selection && before)
              pending.push({ before, after: selection() });
          }
        });
      },
      methods,
    );
  const inner: KnowledgeReadContext = {
    atomic: safeAtomic,
    entities: wrap("entities", ["register", "ensure", "hydrate"]),
    slots: wrap("slots", ["register", "widenToSet", "hydrate"]),
    state: wrap("state", [
      "recordClaim",
      "recordEvent",
      "setClaimStatus",
      "applyConflict",
      "applyAtomicUpdate",
      "hydrate",
    ]),
    evidence: wrap("evidence", [
      "addArtifact",
      "addUtterance",
      "addProvenance",
      "recordClaim",
      "applyAcceptance",
      "hydrate",
    ]),
    entityReferences: wrap("entityReferences", ["attach", "hydrate"]),
    labels: wrap("labels", ["attach", "hydrate"]),
    lifecycle: wrap("lifecycle", [
      "attach",
      "reinforce",
      "reinforceOccurrence",
      "weaken",
      "reactivate",
      "decay",
      "hydrate",
    ]),
    relations: wrap("relations", [
      "link",
      "hydrate",
      "establishAssociation",
      "adjustAttraction",
    ]),
  };
  persistEnabled = true;

  return {
    context: inner,
    store,
    persist,
    reload(): void {
      persistEnabled = false;
      hydrate();
      persistEnabled = true;
    },
    close(): void {
      store.close();
    },
  };
}

function persisting<T extends object>(
  target: T,
  observe: (
    method: string,
    args: unknown[],
    operation: () => unknown,
  ) => unknown,
  mutating: readonly string[],
): T {
  const names = new Set(mutating);
  return new Proxy(target, {
    get(source, property, receiver) {
      const value = Reflect.get(source, property, receiver);
      if (typeof value !== "function" || typeof property !== "string") {
        return value;
      }
      if (!names.has(property)) {
        return value.bind(source);
      }
      return (...args: unknown[]) => {
        return observe(property, args, () =>
          (value as (...inner: unknown[]) => unknown).apply(source, args),
        );
      };
    },
  }) as T;
}
