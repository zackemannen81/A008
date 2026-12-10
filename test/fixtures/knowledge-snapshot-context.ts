// Reference adapter from 881c788 (A008-0231 parity oracle). Only import paths and formatting changed.
import {
  captureSnapshot,
  loadSnapshot,
} from "../../src/memory/knowledge/knowledge-transaction.js";
import type { Database as BetterSqliteDatabase } from "better-sqlite3";
import type { ProjectId } from "../../src/identity/types.js";
import { EvidenceStore } from "../../src/memory/knowledge/evidence.js";
import { ClaimEntityReferenceStore } from "../../src/memory/knowledge/entity-references.js";
import { RelationIndex } from "../../src/memory/knowledge/expand.js";
import { KnowledgeLabelStore } from "../../src/memory/knowledge/labels.js";
import { EvidenceLifecycleStore } from "../../src/memory/knowledge/lifecycle.js";
import {
  EntityRegistry,
  SlotRegistry,
} from "../../src/memory/knowledge/registry.js";
import type { KnowledgeReadContext } from "../../src/memory/knowledge/read-types.js";
import { KnowledgeState } from "../../src/memory/knowledge/state.js";
import {
  SqliteKnowledgeStore,
  type KnowledgeNamespaceSnapshot,
} from "../../src/memory/knowledge/sqlite-store.js";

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

  let loadedRevision = "";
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
        const before = captureSnapshot(inner);
        const result = operation();
        store.updateNamespace(before, captureSnapshot(inner));
        lockedRevision = store.revision();
        return result;
      } catch (error) {
        // Reload after SQLite has rolled back (the outer catch below).
        throw error;
      } finally {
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
  const inner: KnowledgeReadContext = {
    atomic: safeAtomic,
    entities: persisting(entities, safeAtomic, ["register", "ensure"]),
    slots: persisting(slots, safeAtomic, ["register", "widenToSet"]),
    state: persisting(state, safeAtomic, [
      "recordClaim",
      "recordEvent",
      "setClaimStatus",
      "applyConflict",
      "applyAtomicUpdate",
      "hydrate",
    ]),
    evidence: persisting(evidence, safeAtomic, [
      "addArtifact",
      "addUtterance",
      "addProvenance",
      "recordClaim",
      "applyAcceptance",
      "hydrate",
    ]),
    entityReferences: persisting(entityReferences, safeAtomic, [
      "attach",
      "hydrate",
    ]),
    labels: persisting(labels, safeAtomic, ["attach", "hydrate"]),
    lifecycle: persisting(lifecycle, safeAtomic, [
      "attach",
      "reinforce",
      "reinforceOccurrence",
      "weaken",
      "reactivate",
      "decay",
      "hydrate",
    ]),
    relations: persisting(relations, safeAtomic, [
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
  atomic: <R>(operation: () => R) => R,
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
        return atomic(() =>
          (value as (...inner: unknown[]) => unknown).apply(source, args),
        );
      };
    },
  }) as T;
}
