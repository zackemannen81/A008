# Memory-schema — förslag för ägargranskning

Status: Approved design — ägargodkänt 2026-12-11; implementation A008-0233
Datum: 2026-12-11 | Uppgift: A008-0232 | Källbaslinje: 0e2f7ba
Krav: [godkänd målbild M01–M14](../MEMORY_TARGET.md).
Detta är en granskningsbar logisk/fysisk skiss, inte körbar DDL eller en migration.

## Snabböversikt: det jag föreslår

1. **En kanonisk kunskapspost per påstående/version.** Current och History är roller
   på samma bärare. Separata kopior i claim/slot_claim/binding/full-payload försvinner
   i förslaget. Olöst kunskap får rollen evidence utan konstruerad state-adress.
2. **Små lokala heltalsnycklar.** Externa identiteter och gamla API-ID:n mappas vid
   gränsen; projekttillhörighet härleds via objekten. Ingen 52-teckens namespace på
   varje klassificerings-, historik- eller livscykelrad.
3. **Objekt och semantiska adresser beskriver vad kunskapen gäller.** Projekt,
   workspace, fil, person och uppgift kan särskiljas. Text för modellen byggs från
   meningen och etablerade kopplingar, inte från ihopklistrade tekniska ID:n.
4. **Rättelser och konflikter är explicita samband.** De kan inte försvinna bara
   för att en motsägande post är dormant. Aktuellt tillstånd blir en läsvy, inte
   en andra kopia av samma värde.
5. **Källor refereras hos sin ägare.** En källreferens kan bära version och
   observationsmetadata, men inte en extra kopia av hela konversationen.
6. **Användning rapporteras i ordinarie modellflöde.** Runtime äger projektionens
   tillfälliga karta; Memory-engine får validerade interna mål och skriver
   deduplicerat livscykelutfall. Inget extra användningsanalysanrop.

Skissen har **18 logiska tabeller**, inklusive metadata och kompatibilitetsmappning,
mot dagens 28 deklarerade tabeller. Det är ingen verifierad besparingsprognos:
slutlig SQL/constraints/indexering kan kräva justering. Målet är färre dubbla
auktoritativa representationer och nödvändiga fält, inte ett godtyckligt tabellantal.
Exakta fält nedan är designförslag, inte redan godkända produktkrav.

## Logisk bild

```mermaid
flowchart LR
  P[Partition / åtkomstgräns] --> O[Objekt och alias]
  O --> A[Semantisk adress]
  A --> K[Kunskap: current / history / evidence]
  O --> K
  K --> T[Tags och domains]
  K --> S[Källreferenser hos annan ägare]
  K --> C[Förändringar och rättelser]
  K --> F[Konflikter med deltagare]
  K --> L[Livscykel]
  K --> R[Associationer med egen livscykel]
  Q[Runtime: projektion + positioner + användningssignaler] --> E[Deduplicerade minneshändelser]
  E --> L
  E --> R
```

## Tabeller och deras motivering

Notation: `id` är lokal SQLite INTEGER PRIMARY KEY. `?` betyder nullable.
Alla referenser nedan avser FK till en angiven intern tabell om inte uttryckligen
beskrivet som extern referens. Ordning och unknown/open måste representeras
uttryckligen; inga defaultvärden får skapa påhittad information.

| # | Tabell | Föreslagna huvudfält | Egen information och behov |
| --- | --- | --- | --- |
| 1 | `memory_partition` | id, external_owner_ref UNIQUE | Befintlig projekt-/åtkomstgräns en gång; extern ägare bestämmer åtkomst. Semantiska tags är inte behörighet. M13. |
| 2 | `memory_object` | id, partition_id, kind, identity_key, display_name, parent_id?, relative_locator? | Ett identifierat objekt i etablerat sammanhang. UNIQUE(partition_id, identity_key); namn ensam är aldrig identitet. M01–03. |
| 3 | `object_alias` | object_id, alias, position | Flera namn/alias med bevarad ordning; samma alias får avse flera objekt. M02. |
| 4 | `semantic_address` | id, subject_id, predicate, context_object_id?, cardinality, value_type | En egenskap/relation och dess kontext, inte en kopia av värdet. Single/set och workspace-tillämplighet bevaras. M06/M13. |
| 5 | `knowledge` | id, address_id? XOR subject_id?, kind, meaning_json, role, about_time_json, known_at, certainty? | Kanonisk mening för just den versionen; role=current/history/evidence. Adresslös kunskap har ett verkligt subjekt men inget fabricerat HEAD. M03/M06–08. |
| 6 | `knowledge_object` | knowledge_id, object_id, role, position | Ytterligare namngivna/relaterade objekt i meningen; primärsubjektet dupliceras inte. M02. |
| 7 | `classification` | knowledge_id, axis, value, position | Normaliserade tags/domains och deras ordning. UNIQUE(knowledge_id,axis,value). Inga rader betyder tom lista; knowledge-kind finns på ägaren. M04. |
| 8 | `source_ref` | id, partition_id, owner_kind, owner_ref, version_ref?, actor_id?, observed_at?, locator? | Pekar till conversation, filversion eller runtime-evidens; attribution och observationskontext. Ingen råtranskriptkopia. M05/M12. |
| 9 | `knowledge_source` | knowledge_id, source_id, relation, position | Många källor kan stödja, motsäga eller attribuera samma uppgift. Relation är källans roll, inte en sanningspoäng. M05/M09. |
| 10 | `knowledge_change` | id, kind, recorded_at, reason, occurrence_ref | Motiverad transition/correction/retraction/difference_unknown/conflict_resolution. Tidpunkten här är registrering, inte påhittad world-time. M06–09. |
| 11 | `change_member` | change_id, knowledge_id, role, position | before/after/evidence; flera gamla/nya/underlag kan knytas till samma atomiska beslut. Bevarar rättelsekedja utan att skriva om gammal mening. M06–09. |
| 12 | `conflict` | id, address_id?, status, reason, opened_at, resolution_change_id? | En uttrycklig olöst/resolved konflikt. Adress får saknas om identiteten/tillämpligheten ännu är oklar. M09. |
| 13 | `conflict_member` | conflict_id, knowledge_id | Vilka påståenden konflikten gäller; fler än två tillåts. Contested härleds från öppna konfliktmedlemskap. M09. |
| 14 | `knowledge_lifecycle` | knowledge_id PK, strength, strength_at, last_reinforced_at?, policy_json, pinned | En enda styrkebas och den tillämpliga policyn. Active/effectiveStrength beräknas vid läsning. M10–11. |
| 15 | `association` | id, from_id, to_id, relation, scope_json, strength, strength_at, last_reinforced_at?, policy_json, attraction, attraction_at, last_adjusted_at? | Riktad, scope-kvalificerad länk mellan kunskapsposter med egen styrka och attraction. Dessa är olika från källstöd och objektreferenser. M04/M10. |
| 16 | `memory_event` | id, occurrence_ref, knowledge_id? XOR association_id?, kind, at, before_json?, after_json, source_id?, usage_basis? | Validerat livscykelutfall, audit och idempotenskvitto i samma händelse. Ingen full run-logg; små typade värden för ändrade mått/policy. M10–11. |
| 17 | `external_identity` | partition_id, external_kind, external_id, exakt en target-FK | Bevarar äldre publika identiteter utan långa ID:n i varje barnrad. PK(partition_id,external_kind,external_id) bevarar även gamla projektlokala ID:n. Target-FK-kolumner för object/address/knowledge/source/association/change/event; CHECK exakt en. M01 och migreringskompatibilitet. |
| 18 | `memory_schema` | singleton PK, version, migration_state, migration_ref? | Schemaversion och färdigställandemarkör, inte ny projektauktoritet. Använd inte SQLite user_version när andra ägare delar filen. |

### Föreslagna integritetsregler

- Alla FK kräver befintlig ägare. Kopplingar får inte korsa partitioner genom
  alias, externa ID:n, källor eller konflikter; åtkomstkontroll gäller även expansion.
- En semantisk adress är unik för subjekt, predikat och normaliserad kontext.
  NULL-kontext måste normaliseras i dess unikhetsregel; vanlig SQLite-UNIQUE räcker inte.
- Konfliktmedlemskap är unikt per (conflict_id, knowledge_id). Öppna konflikter
  kräver minst två deltagare; resolution kräver ett dokumenterat förändringsbeslut.
- Förstärkningskvitto är unikt per (occurrence_ref, måltyp, mål-ID, reinforcement).
  Separata partiella unika index för knowledge och association undviker NULL-fällan.
  En ny signalkälla eller replay får inte skapa ett andra positivt utfall för samma mål.
- Ordning är explicit i flervärda relationer. Ägande huvudnycklar och CHECK för
  XOR, tillåtna varianter och ändringsmedlemmar ska konkretiseras före DDL.
  Den här skissen utger sig inte för att redan ha verifierade SQL-constraints.

### Vad JSON får innehålla

Ägarens granskningsuppföljning 2026-12-11:
[granska JSON-fältens gränser](../backlog/memory-json-field-boundaries.md) inför
detaljerad implementation och efter införande, så att de inte blir allt-i-allo.
Fältnamnen här anger JSON-innehåll; binärt JSONB-format är inte beslutat.

`meaning_json` är den enda kanoniska meningen för versionen, med typat kontrakt:
- egenskapsvärde eller uppsättning värden när adressen är löst;
- relationsvärde med objektreferenser via `knowledge_object` och etablerade roller;
- händelse/plan med relevanta innehållsfält;
- ett fritt påstående när meningen ännu inte är strukturellt löst.

Inga extra kopior av id, subject, role, tags, livscykel eller en hel databaspost
läggs i payloaden. Semantisk text får innehålla namn när namnet självt är innehåll;
den används inte som dold identifierare. Renderer behöver typade regler för
objekt/subjekt och kvalifikationer. Oklart/anoforiskt innehåll ska flaggas, inte
magiskt bli självbärande genom en ny modellgissning vid varje retrieval.

`about_time_json` är en uttrycklig union för unknown, point och interval. Point
bär värde och precision; interval bär start och slut där unknown och open skiljs
åt. Framtida, historiskt och okänt stöds. `known_at` är separat. Inga tidsgränser
läggs dubbelt i payload och fristående kolumner med konkurrerande auktoritet.
Expression-index för etablerade tidsfrågor kan tillkomma efter queryplan-mätning.

`policy_json` är ett validerat numeriskt policysnapshot: version, severity där den
är relevant, decayLambda, threshold, boost, maximum samt nödvändiga äldre
underhållsparametrar vid migration. Det är inte en kopia av aktuell styrka/state.
Associationens attraction har egna parametrar och neutral decay; befintlig
valence/mening får inte blandas ihop med negativ retrieval-signal.
`scope_json` är en normaliserad uppsättning tillämplighetsnamn, inte ACL.
`before_json/after_json` i event är typade auditvärden; ingen obegränsad
attraction-adjustments-lista i varje association.

## Identitet och isolering

Interna FK blir heltal. Externa identiteter behålls vid import/export/API, via
partitionens referens eller external_identity. Migrering får aldrig slå ihop
claims/bindings bara för att deras label eller värde är lika. Flera äldre ID:n
kan först efter verifierad identitetsmappning peka på samma kanoniska post.

Projektets registrerade namn/rot och åtkomst ägs fortsatt av projektregistret.
Objektets display_name är ett semantiskt namn; ett host-hanterat projekt-/workspace-
objekts aktuella plats löses hos dess ägare. Ingen konkurrerande rotkonfiguration
kopieras in. relative_locator beskriver en intern fil under rätt objekt.

Första möjliga migration behåller nuvarande projektpartitioner. Samma fysiska fil
eller interna int-ID:n innebär inte global åtkomst. Varje läsning auktoriserar
partitionen innan expansion; alla objekts-, käll-, ändrings- och konfliktlänkar
valideras mot denna gräns. FK skyddar existens; cross-partition-integritet kräver
även transaktionsvalidering eller trigger och negativa tester. Delad kunskapsbank
kan inte aktiveras enbart genom att ta bort ett WHERE-villkor.

## Current, History och konflikt utan dubbla värdebärare

`role=current` betyder etablerad tillämplig post, inte garanterad sanning.
En löst single-adress har högst en sådan post; en set-adress kan ha flera distinkta
medlemmar. Framtida/olösta uppgifter ligger som evidence tills de är tillämpliga.
Current-vyn läser samma knowledge-rader och kontrollerar world-time, adressens
cardinality och relevanta öppna konflikter. Vid konflikt returneras ett konfliktpaket,
inte en tyst vinnare. Det tidigare etablerade tillståndet får finnas kvar internt
men visas då bara med sin kvalifikation. Ingen `contested`-flagga dupliceras på
varje claim och address.

History är bevarade versioner. Känd rättelse hittas via change_member -> change ->
övriga medlemmar. En konflikt kopplar flera knowledge-rader, medan förändringsposten
anger varför och på vilket underlag dess lösning accepterades. Resolved är inte
liktydigt med att båda påståendena var fel: det kan ha varit olika tider/objekt.
Tidigare mening skrivs inte över av en correction.

Constraints för single/set, interval och konfliktlösning måste valideras tillsammans
under write-lock med revision-kontroll. Ett generellt UNIQUE(address_id,role) vore
fel för set-adresser och historik. Detta måste utformas i DDL/transaction acceptance
innan schemat kan frysas för implementation.

## Exempeltransaktioner

**Tillstånd blir klart:** läs adress och current-version under lock; lägg till ny
knowledge-mening med känt/okänt slutdatum och separat known_at; gör tidigare post
till history; registrera change + before/after/evidence och källreferenser; skapa
ny livscykel enligt policy. Allt commitas atomiskt. Inget påhittat start-/slutdatum.

**Felaktigt tillstånd rättas:** samma lagringsmekanism, men change.kind=correction.
Gamla posten kan återfinnas som kvalificerad history, inte som tidigare sant state.
Om orsaken är okänd används difference_unknown, inte en gissad correction.

**Konflikt upptäcks:** bevara båda uppgifterna och deras källor; skapa conflict och
medlemmar i samma transaktion. Retrieval som väljer en deltagare måste kontrollera
konflikten innan lifecycle-filter kan ta bort motparten. Vid budgetbrist för ett
fullt paket måste konfliktens innebörd åtminstone bevaras; ingen okvalificerad vinnare.

**Konflikt löses:** lagra motiverat change med evidence-medlemmar vars knowledge_source
pekar till underlaget; uppdatera roller och conflict.resolution_change_id tillsammans.
Modellen föreslår bedömningen, runtime validerar identitet/revision/källkopplingar.
Ingen SQL-regel som ”senaste timestamp” eller ”högst strength” avgör sanning.

**Dormant används:** sökning och projektion skriver ingen förstärkning. Validerad
positiv användning beräknar ny styrka; INSERT memory_event med unik receipt och
UPDATE lifecycle sker i en transaktion. Dubblett av occurrence/target förstärker
inte igen. Active härleds av policyn. Historisk användning gör inte posten current.
Kontroll som motbevisar uppgiften är inte automatisk positiv reinforcement.

## Användningssignal och projektion: förslag till gränssnitt

Runtime håller en versionsbunden karta:
`(run, projection_revision, position) -> (knowledge, meaning/version, primary carrier)`.
Kartan är runtime-kontrollinformation, inte en ny beständig semantisk tabell.
Om en körning ska återupptas måste just dess karta/bindningar kunna återställas
eller projektionen byggas om med nya referenser; gamla signaler får inte omtolkas.
Placeringen i runtime-store avgörs i den kommande runtime-designen.

En **logisk**, ännu inte fastställd signal kan vara:
`{ position: 2, use: "guided_action" }` eller
`{ position: 1, use: "checked_refuted" }`.
Runtime binder själv signalen till det anrop/projektionsrevision som användes.
Modellen får inga databas-ID:n och får inte själv välja ett annat runs bindningar.
Supported use-kategorier och native wire-format är föreslagna, inte frysta.

Rekommendation: samma knowledge förstärks högst en gång per accepterad turn, även
om flera modellrundor markerar den. Befintliga occurrence-regler måste jämföras
innan detta blir slutligt kontrakt. Runtime ackumulerar markeringar; positiva
kandidater valideras vid memory-commit mot senare refutation/rättelse i samma turn.
Det förhindrar att en först använd men sedan motbevisad uppgift automatiskt får
positiv boost. Vid avbruten körning får inga ocommittade markeringar räknas som
redan tillämpade. Exakt commit-/återupptagningspolicy är en granskningspunkt.

En projicerad post kan ha historik/källkvalifikationer från flera knowledge-rader.
**Inget automatiskt fan-out till alla dessa bärare.** Förslaget är en primär bärare
per position; självständigt användbara kompletterande kunskaper får egna positioner.
Mappning och vilket historiskt påstående som faktiskt används kräver scenariotest.
Felaktig aktuell kunskap och korrekt kunskap om en historisk rättelse får inte
likställas bara för att texten förekommer i samma paket.

Inget nytt externt usage-analysis-anrop. Befintlig extraction för ny kunskap kan
kvarstå. Den får inte förstärka samma occurrence igen efter en tillämpad signal.
Signal via providerverktyg/strukturerad output måste fungera utan en extra modellrunda
bara för rapporteringen, inklusive slutsvar. Detta är inte verifierat i denna skiss.
Saknad signal ger ingen gissad boost och ingen automatisk bestraffning. Ett ordmatchat
filnamn eller användarens fråga är inte bevis för modellens användning.

## Vad dagens tabeller föreslås bli

| Dagens familj (A008_knowledge_*) | Föreslagen ersättning / villkor |
| --- | --- |
| schema, migration, meta | memory_schema + importreferens + lokala row-ID:n. Äldre exponerade transition-ID:n bevaras via external_identity; inte genom att kasta historien. |
| entities, entity_labels | memory_object + object_alias. Aliasordning/ambiguity bevaras. |
| slots | semantic_address; cardinality, value-type och kontext behålls. |
| claims, slot_claims, bindings, events | knowledge + knowledge_object/address. Full variantinventering krävs: evidence utan state, event effects, negation, relation/set, återtagna/rejected påståenden och world-time får inte förloras. Dessa kvalifikationer behöver typat meaning-/change-kontrakt före DDL. |
| transitions, corrections | knowledge_change + change_member. Tidigare felaktig mening bevaras explicit. |
| contested | conflict + conflict_member; en flagga ensam räcker inte. |
| artifacts, utterances, provenance | source_ref + knowledge_source och rätt källägare. Import får inte radera lokala original utan verifierad källöverföring. Source-only attribution och flera led måste bevaras hos källägaren eller genom ytterligare dokumenterad källrelation om behov visas. |
| claim_entities | knowledge_object, med rätt roll och sorteringskontrakt. |
| labels, label_index | classification; kind på knowledge, tomhet via tom relationsmängd, ordning via position. Klassificerade källor som idag är utterances måste inventeras: deras retrievalbärande mening kan behöva en evidence-post, inte tyst försvinna med källtabellen. |
| lifecycle, reinforcement_receipts, lifecycle_transitions | knowledge_lifecycle + memory_event; policy/styrkebas respektive receipt/audit har skilda syften. |
| relations, association_lifecycle, association_receipts, association_transitions | association + memory_event. Legacy relations utan livscykel bevaras med uttrycklig legacy-policy, inte uppfunna reinforcement-händelser. |
| slot_index, fts | SQL-index/läsvyer där querybehov finns; eventuell FTS är en återbyggbar cache, inte semantisk ägare. Ta bort endast efter kartlagda konsumenter och verifierad retrieval. |

Skissen föreslår inte att information om rejected/retracted, severity, pinning,
association-attraction, original attribution eller set-intervall kan slängas.
A008-0231:s [fältinventering](../evidence/A008-0231/field-inventory.md) är startpunkt;
hela tiofrågorsgranskningen per föreslaget fält och exporterat kontrakt återstår
innan migrationens nödvändighet och förlustfrihet kan hävdas.

## Befintligt stöd och konkreta gap

Källreferenser avser baslinjen 0e2f7ba; funktioner är stabilare ankare än radnummer.
Detta är läsgranskning, inte nya körda acceptanstester.

| Mål | Befintligt underlag | Bedömning |
| --- | --- | --- |
| Minimal projektion och interna positionskopplingar | [ADR 0061](../adr/0061-minimal-memory-context.md), [semantic-json-model.ts](../../src/orchestration/semantic-json-model.ts), ModelBackedPostOutputKnowledgeAnalyzer.analyze | Befintlig one-based mapping för post-output extraction. Det bevisar inte whole-run usage-signaler eller en komplett självbärande objektprojektion. |
| Domänbeslut och selektiva transaktioner | [sqlite-context.ts](../../src/memory/knowledge/sqlite-context.ts), createSqliteKnowledgeContext; [sqlite-selection.ts](../../src/memory/knowledge/sqlite-selection.ts) | Återanvänd atomisk staging/revision/idempotens-princip. Ny schemaadapter krävs om förslaget godkänns. |
| Direct dormant och ingen read-boost | [read.ts](../../src/memory/knowledge/read.ts), readKnowledge; [live-reader.ts](../../src/memory/knowledge/live-reader.ts) | Direct dormant kandidater finns. Inte ett nytt behov av att boosta vid retrieval. |
| Associativ dormant | [expand.ts](../../src/memory/knowledge/expand.ts), expand | Koden filtrerar routed.memoryState=dormant och dormanta associationer. Ny målbild kräver preciserad admission för relevant dormant kunskap, inte borttagning av alla relevance-gränser. |
| Rättelse med historik | [state.ts](../../src/memory/knowledge/state.ts), #applyCorrection | Binding-värdet skrivs om och correction/audit sparas. Ny modell kräver explicit bevarad gammal uppgift och garanterad kvalificerad projektion; hela gamla beteendet är inte likvärdigt med detta. |
| Konflikter | [state.ts](../../src/memory/knowledge/state.ts), applyConflict; [sqlite-schema.ts](../../src/memory/knowledge/sqlite-schema.ts) | Claims kan märkas contested och slots spärras. En full konfliktentitet med medlemskap/lösningsunderlag och dormancy-säker projektion är inte verifierad här. |
| Exactly-once reinforcement | [lifecycle.ts](../../src/memory/knowledge/lifecycle.ts), reinforceOccurrence; [live-commit.ts](../../src/memory/knowledge/live-commit.ts) | Befintliga receipts och post-output reinforcement kan återanvändas konceptuellt. Ny whole-run insamling/wire/commit är fortfarande en lucka. |
| Operativ återhämtning | [SYSTEMDOC](../SYSTEMDOC.md), State-driven execution; [platform-store.ts](../../src/platform/platform-store.ts) | Befintliga operativa checkpoints ger ingen automatisk persistent usage-map. Nytt runtimekontrakt måste granskas separat. |

## Acceptansfall före genomförd migration

1. Samma filnamn/värde i två projekt och två personer med samma namn förblir olika.
2. Current-fråga får rätt tillämpligt state; historisk fråga får relevant historik.
3. Felaktig history projiceras med rättelse; okänd tid blir inte observationsdatum.
4. Två motstridiga källor för samma historiska tid blir inte nytt current av latest-write.
5. Dormant konfliktpart kan inte döljas när sakfrågan projiceras.
6. Relevant dormant direkt/associativt kan visas utan boost; faktisk användning kan
   ge boost men behöver inte räcka för aktivering. Oanvända grannar förstärks inte.
7. Kunskap som leder till rätt fil kan rapporteras utan att nämnas i slutsvaret.
8. Omordnad projektion, sena signaler, replay och avbruten turn förstärker inte fel post.
9. Samma occurrence via usage-signal och extraction ger högst en boost.
10. Senare refutation i samma turn ger rättelse/konflikt, inte okritisk boost.
11. Worker och extractor tolkar samma semantiska underlag trots positionsmappning.
12. Atomic rollback lämnar inte nytt current utan history/underlag eller receipt utan boost.
13. Set-valued slots, negation, future, source-only evidence, legacy relationer och
    API-identiteter klarar en full variantbaserad gammal/ny jämförelse.
14. Borttagen/förändrad källa beskrivs ärligt; ingen automatisk dormant-radering.
15. Ingen extra extern modellbegäran görs för att identifiera användning, inklusive
    native tool-rounds och final answer. Modellrapportering provas separat från SQL.

## Migration och återgång — endast plan

- Frys ett godkänt detaljerat schema och kontrakt först. Låt schema 5 vara kvar
  tills alla varianter/konsumenter och nya semantiska skillnader är kartlagda.
- Bygg/verifiera på syntetiska och godkända kopior. Ta en verifierbar snapshot/export
  och mappa varje gammal extern identitet och informationsfält; oklarhet stoppar import.
- Importera till separat kandidatlagring, validera FK, tid, konflikt, cardinality,
  receipt/audit och projektion. Ingen samtidig dubbel skrivauktoritet.
- Byte sker under en uttrycklig quiescent ägargräns. Åtkomst och runtime-återhämtning
  måste överleva bytet. Inga användarfiler har öppnats/ändrats av dokumentationsuppgiften.
- Bevarad gammal fil räcker för återgång före nya writes. Efter kandidat-writes
  krävs verifierad bakåtexport eller en uttryckligen godkänd återställningspolicy;
  ingen förlustfri rollback får lovas utan det. ADR 0066:s persist-checkpoint gäller
  bara gamla schema-5-versioner, inte denna föreslagna migrering.
- Mät databas/index/WAL, queryplaner, materialisering, serialisering och modellunderlag
  på jämförbara workloads. Antalet tabeller bevisar varken hastighet eller korrekthet.

## Det ägaren granskar nu

- En kunskapsbärare med roller och explicit adress/objekt i stället för flera värdekopior.
- Explicita förändrings-/konfliktsamband och källreferenser hos rätt ägare.
- Lokala heltalsnycklar med bevarade externa identiteter och nuvarande åtkomstgränser.
- Härledd Active/Contested/current-vy där respektive källa till sanningen är entydig.
- Föreslagen usage-ackumulering per turn, primär bärare per position och inga extra calls.

Ägaren godkände schemaförslaget och beställde autonom implementation 2026-12-11.
Detaljgranskning av fält/varianter, SQL-constraints, wire-kontrakt och migration
ingår i A008-0233. Godkännandet är inte bevis på implementerat beteende.
