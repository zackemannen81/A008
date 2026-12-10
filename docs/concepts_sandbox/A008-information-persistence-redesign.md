# A008 — Information & Persistence Redesign

**Tekniskt förändringsförslag • v0.1 • 2026-12-10**  
Status: Förslag för ägargranskning. Inte godkänd implementationsspecifikation.

## 1. Syfte och bindande avgränsning

Målet är att ersätta onödigt kostsam fysisk informationsrepresentation och persistensbearbetning med minsta tillräckliga representation och selektiva operationer. Memory Engines befintliga funktionalitet ska bevaras. Målmodellen i `docs/CURRENT_MEMORY_MODEL.md` är normativ för semantiken; befintlig implementation är referens för beteendeparitet. Befintliga avvikelser mellan modell och implementation dokumenteras separat, inte rättas i detta uppdrag.

**Samma Memory Engine. Samma prompts. Samma beteende och semantiska utfall. Mindre arbete för att åstadkomma dem.**

| Oförändrat | Tillåten förändring |
|---|---|
| Prompts, modellval och befintliga modellanropskontrakt | Fysisk lagring, nycklar, kolumner och index |
| Retrieval, kandidatselektion, ranking, admission och model-facing envelope | Selektiva SQL-frågor och intern dataåtkomst |
| Extraction, classification, dedupe och reconciliation | Intern representation och identitetsmappning |
| Claims, HEAD, historik, corrections, retractions och contested | Transaktionsimplementation med bevarade atomära garantier |
| Provenance, source types, attribution och evidens | Härledning eller materialisering med verifierad paritet |
| Lifecycle, severity, strength, decay, reinforcement, reactivation och associations | Eliminering av överflödig lagring och bearbetning |
| Projekt-, workspace-, scope- och tidssemantik | Intern optimering utan förändrat observerbart beteende |

Inga nya funktionella krav, prompts, policies, semantiska regler eller kapabiliteter. Inga ändringar av befintligt modellvänt innehåll, urval, ordning, referenser eller betydelse. Identiteter får ändras internt endast om externa kontrakt, referenser och historiska kopplingar bevaras. Inga produktionsdata modifieras under inventering och design.

## 2. Arkitekturprinciper

Utgå från mottagarens operationsbehov, inte producentens tillgängliga data. Skilj identifierande information (nycklar, avgränsning och relationer) från information som ska konsumeras. Båda kan vara nödvändiga. Storlek ensam avgör inte värde.

Bedöm resurskostnaden genom hela livscykeln: lagring, index, läsningar, kopiering, serialisering, jämförelse, transaktioner och överföring. Tillgänglig kapacitet är inte en motivering för förbrukning. Vid osäkerhet väljs den minsta korrekta och reversibla lösningen som uppfyller kända krav. Avsiktlig redundans får finnas när nyttan är verifierbar.

**Funktionell nödvändighet får aldrig härledas enbart från implementationens interna beroenden.**

<!-- pagebreak -->
## 3. Verifierade observationer i befintlig kod

Källgranskningen av remote main i den tidigare diskussionen visar att yttre atomära kunskapsuppdateringar i `sqlite-context.ts` använder före- och eftersnapshots. Vid ändrad revision hydreras namespacet. `sqlite-rows.ts` projicerar båda snapshots till tabellrader, grupperar dem och jämför resultatet innan SQL-deltan skrivs.

```typescript
if (loadedRevision !== store.revision()) hydrate();
const before = captureSnapshot(inner);
const result = operation();
store.updateNamespace(before, captureSnapshot(inner));
```

```typescript
const previous = projectSnapshot(namespace, before);
const next = projectSnapshot(namespace, after);
const deltas = next.map((table, i) => ({
  table,
  oldRows: groups(previous[i]!),
  newRows: groups(table),
}));
```

Oförändrade rader skrivs inte till SQLite i `updateKnowledgeSnapshot()`. Däremot skapas och jämförs hela snapshotrepresentationerna. Det innebär att en lokal ändring kan orsaka arbete proportionellt mot en betydligt större informationsmängd, under skrivtransaktionen. Den faktiska kostnaden och anropsfrekvensen måste mätas.

**Klassificering:** `A008_knowledge_labels` lagrar ett JSON-objekt, medan `A008_knowledge_label_index` lagrar tag/domain-kopplingar. Båda genereras från samma normaliserade värden. Den relationella representationen är en legitim sökstruktur; behovet av den parallella JSON-representationen behöver utredas.

**Identitet:** inspekterade rader visar återkommande namespace-strängar, workspace-UUID:n i entity-ID:n och läsbara labels samt duplicerade fält i kolumner och `payload_json`. Detta visar fysisk redundans, inte att samtliga kopior saknar funktion. Scope-isolering och befintlig modellprojektion måste bevaras.

### Källunderlag och begränsningar

- Normativ modell: `CURRENT_MEMORY_MODEL.md`, särskilt §§ 2–13, 14–30, 31–49, 62 och 67 (uppladdad version 2026-12-09).
- `src/memory/knowledge/sqlite-context.ts`, rader 87–136; blob `667a708543bf80a3ef134175e853d3907a56efaf`.
- `src/memory/knowledge/sqlite-rows.ts`, rader 267–292 och 441–500; blob `b214b9664384da29647f41967a6100307958ba58`.
- `src/memory/knowledge/sqlite-schema.ts`, rader 54–91 och 198–215; blob `4a60323ca0a670f837cb966d8d6c3faf28d8311e`.
- Repo: https://github.com/zackemannen81/A008

Granskningen avser tidigare hämtade källor, inte aktuell lokal worktree. Ingen ny benchmark, migrationskörning eller komplett konsumentinventering har genomförts. Kontrollera revision och aktuella ADR:er innan arbete påbörjas.

<!-- pagebreak -->
## 4. Arbetsordning och beslutspunkter

Arbetet genomförs docs-first. Varje fas ska ha verifierbart underlag; dokumentnamnen nedan är förslag och anpassas till befintlig repository-governance. Ingen fysisk design före godkända informationsbehov och operationskontrakt.

| Fas | Aktivitet och leverans | Beslutspunkt |
|---|---|---|
| 01 | Informationsbehov — `INFORMATION_REQUIREMENTS.md` | Alla befintliga kapabiliteter och invarianter spårbara |
| 02 | Fältvis inventering — `DATABASE_INFORMATION_AUDIT.md` | Producenter, konsumenter, ägarskap, kostnad och okända förhållanden redovisade |
| 03 | Operationskontrakt — `PERSISTENCE_OPERATION_CONTRACTS.md` | Minsta tillräckliga läs- och skrivmängd per operation definierad |
| 04 | Logisk informationsmodell | Identitet, kardinalitet, relationer, ägarskap och temporal semantik godkända |
| 05 | Fysiskt SQLite-schema | Fält, constraints, index och avsiktlig redundans motiverade |
| 06 | Selektiv persistens och dataåtkomst | Semantisk logik och modellkontrakt oförändrade |
| 07 | Migration och verifiering | Paritet, integritet, rollback och uppmätt kostnad godkända |
| 08 | Avveckling | Ersatt kod och lagring saknar kvarvarande nödvändiga beroenden |

### Fältvis informationsrevision

Granska en tabell och ett fält i taget. Använd verkliga exempel. Läsaren ska inte behöva känna till intern kod eller identifierare för att förstå fältets innebörd.

1. Innebörd: vilken konkret information representeras?
2. Ursprung: var uppstår värdet? Exakt kodreferens.
3. Ägarskap: auktoritativ representation, kopia eller härledning?
4. Produktion: när, hur, varför och hur ofta skrivs värdet?
5. Konsumtion: vilka faktiska operationer läser det? Exakt kodreferens.
6. Användning: vad gör varje konsument med det?
7. Funktionellt värde: vilken befintlig kapabilitet möjliggör det?
8. Härledbarhet: finns samma information redan på annat håll?
9. Nödvändighet: vad skulle faktiskt gå förlorat utan representationen?
10. Kostnad: lagring, index, bearbetning, överföring och multiplicitet.

Skilj verifierad observation, hypotes och okänt. Först efter inventering klassificeras varje representation som behåll, omforma, härled, avveckla eller okänd. Ingen ändring under inventeringen.

Exempel: `A008_knowledge_labels.namespace` representerar projektavgränsning; den observerade strängen är 52 ASCII-byte. Det är inte etablerat att samma representation måste ligga på varje rad. Projektavgränsningen i sig ska däremot inte tas bort.

<!-- pagebreak -->
## 5. Operationskontrakt och fysisk designriktning

Följande är befintliga kapabiliteter uttryckta som åtkomstbehov, inte förslag på nya API:er. Återanvänd lämpliga befintliga kontrakt. Urval, ordning, ranking och semantisk beslutslogik ska förbli desamma.

| Operation | Nödvändigt underlag |
|---|---|
| Entity resolution | Relevant scope och identitet |
| Current lookup | Berörd semantisk adress och HEAD |
| History / provenance | Efterfrågade claims, tidsintervall och källor |
| Candidate selection / dedupe | Befintligt kandidatunderlag och semantiskt innehåll |
| Claim commit / state transition | Berörda claims, bindings, evidens, regler och ordning |
| Reinforcement / decay | Berörda lifecycle-poster och idempotensunderlag |
| Association expansion | Berörda noder, kanter och befintliga vikter |
| Snapshot/export | Explicit efterfrågad informationsmängd |

**Exempel: reinforcement.** Läs berörd lifecycle-post och occurrence-underlag; uppdatera enligt samma befintliga regler och spara nödvändigt receipt atomärt. Resultat och felbeteende bevaras. Andra claims, artifacts och historik ska inte behöva rekonstrueras när de inte behövs. Bevara samtliga befintliga invariants, inklusive exakt-en-gång-effekt per occurrence och knowledge.

### Illustrativa representationer (inte migrations-DDL)

| Logisk struktur | Exempel på kompakt representation |
|---|---|
| projects / workspaces | Intern nyckel + extern identitet där den behövs |
| entities | Entity-ID, scope-referens, namn |
| slots | Slot-ID, entity-ID, attribute och nödvändiga regler |
| claims | Claim-ID, strukturerad proposition eller olöst kunskap, nödvändiga kvalifikationer |
| current_state | Slot-ID → ägande claim/binding, där semantiken tillåter det |
| classification | Record-ID → term-ID; tag/domain som typad term |

Enkla single-value-attribut kan potentiellt representeras med HEAD-referens till auktoritativt värde. Set-kardinalitet, relationer, contested, historiska intervall, corrections, retractions, oberoende stöd och unresolved knowledge kräver sin befintliga semantik. Exemplen är inte en fullständig tabellista och utelämnande betyder inte avveckling.

Använd kompakta lokala nycklar där det är korrekt; bevara externa identifierare där integrations- eller kontinuitetskontrakt kräver dem. Utred strukturerade scope-referenser i stället för sammansatta strängar. Undersök om klassificeringsrelationerna kan vara auktoritativa och JSON härledas. Bevara skillnader mellan utterances, claims och övriga kunskapsbärare.

**Ingen ändring av modellprojektionen ingår.** Resonemanget om informationsbehov i tidigare exempel med dubblettkontroll är en designprincip, inte tillstånd att förändra dagens extractor- eller classifier-input. Befintlig modellvänd representation återbildas exakt där kontraktet kräver det.

<!-- pagebreak -->
## 6. Implementations- och verifieringsstrategi

Ersätt generell snapshotbearbetning för lokala ändringar med explicit selektiv dataåtkomst och riktade skrivningar. Låt befintlig semantisk logik avgöra vilka förändringar som ska ske. Validera mot aktuellt berört tillstånd och skriv atomärt. Bevara commitordning, rollback, idempotens, samtidighetsgarantier och felhantering. Fullständiga snapshots behålls när en befintlig operation faktiskt behöver dem; ingen ny generell snapshotmotor.

| Nuvarande princip | Föreslagen princip |
|---|---|
| Capture before → operation → capture after → projicera och jämför helhet → skriv delta | Läs berörd information → befintlig semantisk operation → validera → skriv berörda poster → commit |

### Verifiering av funktionell paritet

Frys referensrevision, konfiguration, prompts och testdata. Kör samma input och återspela exakt samma modellresponser mot gammal respektive ny implementation. Jämför modellvända requests, selekterade items och ordning, externa referenser, state och observerbara resultat. Oberoende probabilistiska modellkörningar är inte ett tillförlitligt paritetstest.

Regressioner ska täcka befintliga beteenden för claims, HEAD/historik, contested, corrections/retractions, provenance/source types, workspace-isolering, temporal giltighet, unresolved knowledge, classification, dedupe, reinforcement, decay, dormant recovery, associations, retrieval och extraction. Testa samtidiga transitions, fel/rollback, återstart och idempotens. Bevara befintliga felutfall och kontrakt. Eventuella upptäckta avvikelser mellan normativ modell och dagens beteende rapporteras separat.

### Resursverifiering

Mät samma operationer på representativa databaskopior och syntetiska datamängder (exempelvis 100, 1 000, 10 000 och 100 000 claims). Registrera baseline före ändring och jämför med samma arbetslast, index, konfiguration och miljö efteråt. Mät inte förbättring genom antal borttagna tabeller eller kodrader.

| Mätvärde | Vad det visar |
|---|---|
| DB-, WAL- och indexstorlek | Fysisk kostnad |
| SQL-operationer och bearbetade rader | Selektivitet och write/read amplification |
| Serialiserade byte och snapshots | Transformationskostnad |
| Transaktionstid och väntan på skrivlås | Samtidighet |
| Event-loop-fördröjning | Runtime-responsivitet |
| Provider request bytes/tokens | Paritet i modellkommunikation och eventuell oavsiktlig regression |
| Tid per verifierad operation | Praktisk resursnytta |

Målet är att arbete vid en lokal uppdatering huvudsakligen beror på berörda poster, inte hela kunskapsbanken. Indexuppslag har fortfarande en skalningskostnad. Inga kvantitativa förbättringar antas innan mätning. Använd befintlig Super Observer där tillämpligt och enkel lokal instrumentering; ingen ny observability-plattform.

<!-- pagebreak -->
## 7. Migration, övergång och avveckling

Behåll SQLite som arbetsantagande. Ett motorbyte skulle blanda samman flera förändringar och göra nyttan svårare att isolera. Ändra inte produktionsdatabas under designfasen.

1. Skapa verifierad SQLite-backup (inklusive korrekt hantering av WAL) och fastställ referensrevision samt representativa testdata.
2. Skapa nytt schema i isolerad testdatabas efter godkänd design.
3. Implementera selektiva operationer med återanvändning av befintlig semantisk logik.
4. Migrera data via explicit identitetsmappning. Bevara externa referenser, scope, temporal ordning och alla evidenskedjor. Återbilda härledda index där det är godkänt.
5. Verifiera integritet, fullständighet och semantisk paritet. Kör regressions-, samtidighets- och prestandatester.
6. Planera kontrollerat cutover utan samtidiga skrivare mot två konkurrerande sanningskällor. Testa återställning och hantering av eventuella nya writes efter cutover innan produktionsbyte.
7. Byt persistenslager först efter ägarens godkännande. Avveckla gamla tabeller, kod och kompatibilitetsvägar först efter verifierad övergång och godkänd retention/rollback-plan.

Undvik permanent dual-write och nya parallella sanningskällor. Behåll backup och möjlighet att återgå enligt övergångsplanen. Inga data får försvinna därför att de inte finns i ett förenklat schemaexempel.

### Separat uppdrag: PlatformStore

PlatformStore omfattas inte av Memory Engine-ombyggnaden. Dess streamfragment, live distribution, exekveringsjournal, checkpoints och återkommande snapshots behöver en egen inventering och ett separat auktoriserat förändringsuppdrag. Utgångspunkten där är att skilja liveinformation, auktoritativt exekveringstillstånd och diagnostik. Bevara befintlig resume- och durability-semantik. Transportgranularitet ska inte automatiskt bestämma persistensgranularitet.

### Rekommenderad första leverans

Auktorisera endast fas 1–3 som read-only utredning. Granska informationsbehov, fältinventering, operationskontrakt och baseline innan fysisk design godkänns. Agenten får inte skapa schema, migrera data eller ändra prompts eller semantisk logik inom utredningsuppdraget.

Fortsatt arbete måste följa repository-governance, aktuell uppgiftsstruktur och gällande auktoritativa dokument. Okända beroenden ska identifieras, inte fyllas i med nya krav.

**Preserve semantic complexity. Eliminate accidental complexity.**

<!-- pagebreak -->
## Bilaga A. Agentdirektiv — A008 — Information & Persistence Redesign

### Objective

Redesign the physical information representation and persistence mechanisms of A008 to achieve minimum sufficient resource consumption while preserving all required semantic and operational capabilities.

The normative knowledge, state, memory and context model defines the required behavior. The existing database schema and implementation do not constitute requirements merely by existing.

### Governing principles

- Derive information requirements from actual functional needs.
- Derive physical representation from information requirements and operation contracts.
- Evaluate information from the consumer's perspective, never solely from the producer's knowledge.
- Evaluate resource consumption across the entire information lifecycle, including multiplicity and cumulative cost.
- Do not persist information merely because it is available.
- Do not transmit information merely because it is stored.
- Do not perform operations merely because they are inexpensive.
- Prefer the smallest sufficient, correct and reversible solution whenever additional requirements remain unestablished.
- Preserve explicit information ownership and avoid unnecessary duplication.
- Preserve all normative semantic invariants.

### Execution

Complete the following phases in order:

1. Establish normative information requirements.
2. Inventory existing tables, fields, producers, consumers and resource costs.
3. Establish explicit operation contracts.
4. Define the logical information model.
5. Define the minimum sufficient physical database schema.
6. Implement selective persistence and retrieval.
7. Migrate and verify semantic equivalence, integrity and resource consumption.
8. Retire superseded implementation and storage structures.

Each phase must produce independently verifiable evidence. Do not proceed to physical database design before information requirements and operation contracts have been established and approved.

<!-- pagebreak -->
### Information audit

For every persisted field, establish:

- What information it represents.
- Where the information originates.
- Who owns the authoritative representation.
- Which operations write and consume it.
- What the consumer actually does with it.
- Which required capability justifies its existence.
- Whether it can be derived from existing authoritative information.
- Its cumulative resource cost.

An existing implementation dependency is not sufficient evidence of functional necessity.

### Acceptance

The redesigned system must preserve the normative knowledge model, including immutable knowledge, current state, history, provenance, scope isolation, lifecycle, reinforcement, associations and selective retrieval.

Local operations must not require unrelated information to be loaded, reconstructed, serialized, compared or transferred.

Model-facing information must be sufficient for the intended semantic operation without exposing irrelevant internal representation. For this task, preserve the existing model-facing representation and contracts; report existing deviations separately.

All intentional redundancy must have an explicit, verifiable purpose.

No production data may be modified or removed during the inventory and design phases.

Performance improvements must be demonstrated through measurements rather than assumed from implementation changes.

### Strict functional preservation (controlling scope)

This redesign is exclusively concerned with physical data representation, persistence, data access, transaction efficiency and resource consumption.

All existing semantic behavior, prompts, policies, decision logic, functional contracts and model-facing representations must remain unchanged.

Identical inputs and identical model responses must produce semantically equivalent results before and after the redesign.

No new functional requirements, capabilities, semantic rules or behavioral changes may be introduced.

Existing discrepancies between documented intent and implemented behavior must be reported separately and must not be corrected within this task.

Internal identifiers and physical representations may change, provided that identity, relationships, provenance, history and observable behavior are preserved.

The redesign must be functionally transparent to all consumers of the Memory Engine.

**Preserve semantic complexity. Eliminate accidental complexity.**
