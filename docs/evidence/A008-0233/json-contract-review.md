# A008-0233 — JSON contract review (in progress)

Status: In Progress; migration/default-path acceptance not complete
Authority: PC-LF-03/07, MEMORY_TARGET M14 and owner-requested backlog follow-up.

## Candidate fields

| Field | Meaning / owner | Producer and consumer | Why JSON / excluded contents | Verification |
| --- | --- | --- | --- | --- |
| knowledge.meaning_json | One semantic version, memory owner | canonicalKnowledgeInputSchema / putKnowledge / knowledge / baseText | Closed value/text/relationship/predicate/event/plan/assertion variants. Assertion wording and structured proposition have distinct roles: retained source formulation versus machine-readable meaning, not competing current-state rows. No lifecycle, tags, IDs or arbitrary record envelope. | Unknown keys, bounded recursive semantic values, valid array value |
| knowledge.about_time_json | World time with precision and unknown/open distinction | aboutTimeSchema / putKnowledge / knowledge / baseText | Closed temporal union; not runtime observation time or a second canonical record. | Unknown world time survives correction; precision mismatch rejected |
| lifecycle.policy_json | Policy applicable to strength evaluation | lifecyclePolicySchema / attachLifecycle / lifecycle | Closed numeric contract; current strength is a column, not duplicated. Legacy policy parameters need explicit import mapping. | Extra strength field rejected; effective strength and threshold tested |
| association.policy_json | Edge decay policy | associate / search | Same closed policy contract; attraction policy mapping remains to implement. | Scope/decay admission tests still to broaden |
| association.scope_json | Ordered, normalized applicability names | scopeSchema / associate / search | Bounded string list; not ACL and not raw request metadata. | Duplicate/invalid scope validation; cross-partition APIs reject |
| event.before_json / after_json | Small lifecycle outcome measures | eventMeasuresSchema / reinforce | Closed measurements, no unbounded history list. Each event is a separate auditable row. | Receipt + strength atomicity, exactly-once and threshold checks |

The initial semantic-value contract limits depth to 16 and encoded bytes to 65536;
this protects parsing/storage against cyclic or growing envelopes. These are
candidate validation limits, not permission to silently truncate imported data.
Unrepresentable legacy input must stop import with a diagnostic. Check existing
valid producer limits before accepting these bounds for ordinary operation.

## Still required

- Complete field/variant migration audit (including all old lifecycle parameters,
  event effects, negation, source-only records and attribution).
- Reconcile candidate numeric limits with existing accepted input contracts.
- Representative payload/query measurements and indexed-query decisions.
- Verify no source-original or compatibility metadata escapes into a generic JSON bag.
- Repeat this review against final implementation; keep the backlog open until then.
