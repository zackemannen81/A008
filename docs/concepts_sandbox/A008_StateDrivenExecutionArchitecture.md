# A008 – State-Driven Execution Architecture

**Version:** 0.1  
**Status:** Architectural proposal – draft  
**Scope:** Execution lifecycle, operational state, progression, context projection and execution resource orchestration.

---

## 1. Grundläggande avsikt

A008 ska utvecklas från en huvudsakligen konversations- och historikdriven agentruntime till en tillståndsdriven exekveringsmiljö där probabilistisk intelligens integreras i en deterministiskt kontrollerad process.

Modellen ska inte bära ansvaret för att kontinuerligt rekonstruera arbetstillstånd, upprätthålla exekveringskontinuitet, administrera historik eller schemalägga operationer vars beroenden redan är kända.

Dessa ansvar ska ägas av runtimen.

Språkmodeller ska primärt användas för uppgifter som kräver semantisk förståelse, problemlösning, kreativitet, bedömning och beslut under osäkerhet.

> Intelligence should resolve uncertainty, not maintain certainty.

När information har etablerats, verifierats och representerats i ett strukturerat tillstånd ska den inte behöva härledas på nytt vid varje efterföljande modellinvokation.

---

## 2. Arkitekturprinciper

- Use intelligence where intelligence is required. Use algorithms everywhere else.
- Intelligence should resolve uncertainty, not maintain certainty.
- Execution is a runtime responsibility, not a model capability.
- Continuity belongs to the system, not the execution resource.
- Context is a projection of state, not an accumulation of history.
- Store once. Update atomically. Project selectively.
- Preserve evidence independently of its cognitive representation.
- Optimize for verified progression, not generated activity.
- Be loyal to the problem, not to your solution.

---

## 3. Problemformulering

Den nuvarande exekveringsmodellen använder verktygsinteraktioner, workflow, checkpoints och återkommande semantisk kontextreducering för att upprätthålla kontinuitet inom en pågående turn.

Denna modell fungerar, men medför flera potentiella begränsningar vid längre och mer komplexa uppgifter:

- Återkommande överföring av redan känd information.
- Överlappande representationer av samma arbetstillstånd.
- Probabilistisk rekonstruktion av tidigare etablerade fakta.
- Växande kontext mellan reduceringstillfällen.
- Risk för informationsförlust vid reducering.
- Upprepade undersökningar och återbesök av tidigare blockerare.
- Begränsad maskinell kontroll över faktisk progression.
- Onödigt beroende av modellinvokationer mellan deterministiska operationer.

Den föreslagna arkitekturen ska angripa dessa problem vid deras informationsmässiga och exekveringsmässiga ursprung, snarare än att enbart förbättra reduceringen av deras konsekvenser.

---

## 4. Konceptuell ansvarsfördelning

Följande är logiska ansvarsområden. De innebär inte nödvändigtvis separata processer, tjänster eller nya implementationer.

| Ansvarsområde | Primärt ansvar |
|---|---|
| Intelligence | Förståelse, resonemang, problemlösning och beslut under osäkerhet |
| Execution Engine | Exekvering, livscykler, beroenden, resursval och samordning |
| State Engine | Aktuellt känt arbetstillstånd, entities, revisioner och giltighet |
| Progression Controller | Uppgiftsprogression, verifiering, blockerare och avslut |
| Runtime Librarian | Selektiv projektion av information till nästa exekveringsresurs |
| Evidence Ledger | Spårbar historik över operationer, observationer och tillståndsövergångar |
| Memory Engine | Långsiktig kunskap och kontinuitet mellan turns och sessioner |

Varje informationskategori och tillståndsövergång ska ha en uttryckligt definierad ägare.

---

## 5. Task Contract

Varje icke-trivial exekvering ska utgå från ett identifierbart uppgiftskontrakt.

Kontraktet ska, i den omfattning uppgiften kräver, definiera:

- Avsett resultat.
- Auktoritativa informationskällor.
- Begränsningar och behörigheter.
- Tillåtna exekveringsresurser.
- Acceptanskriterier.
- Resursbudgetar.
- Villkor för avslut och eskalering.

Uppgiftskontraktet är överordnat det tillfälliga exekveringsflödet.

En exekveringsplan får anpassas när nya observationer motiverar det, men får inte självständigt förändra uppgiftens avsikt, auktoritet eller acceptanskriterier.

---

## 6. Atomic Runtime State

### 6.1 Grundmodell

Runtimen ska kontinuerligt underhålla ett strukturerat arbetstillstånd för den pågående exekveringen.

Arbetstillståndet ska inte behöva rekonstrueras ur en linjär konversationshistorik inför varje modellinvokation.

Information ska representeras genom identifierbara entities, observationer, revisioner och relationer.

Exempel på operationella entities:

- File
- Symbol
- Artifact
- Command
- Test
- Task
- Workflow step
- Operation
- Execution job
- Finding
- Hypothesis
- Blocker
- Decision

Listan är illustrativ. Varje entity-typ måste motiveras av ett faktiskt informations- eller exekveringsbehov.

### 6.2 Entity identity

En entity ska ha en stabil identitet inom sitt tillämpningsområde.

En fil kan exempelvis identifieras genom normaliserad sökväg i kombination med workspace- och worktree-identitet.

Upprepade observationer av samma entity ska inte skapa konkurrerande representationer av dess identitet.

### 6.3 Revisioner och HEAD

Varje revisionsbar entity ska kunna associeras med sitt senast verifierade tillstånd.

En Git-inspirerad modell används som konceptuell förebild:

- Base revision.
- Atomic changes.
- Revision history.
- Current HEAD.

Oförändrat innehåll ska inte behöva lagras som en ny fullständig kopia efter varje observation.

Där det är lämpligt kan förändringar representeras som atomära deltas eller referenser till redan existerande innehåll.

Den konkreta lagringsrepresentationen ska väljas efter verifierade behov, inte utifrån ett generellt krav på att samtliga entities måste implementera diffbaserad versionshantering.

### 6.4 Aktualitet och invalidation

HEAD representerar senast etablerat arbetstillstånd, inte en garanti för att den externa verkligheten är oförändrad.

Resultat och slutsatser ska kunna bindas till de revisioner, konfigurationer och förutsättningar som de etablerades under.

Om en relevant förutsättning förändras ska beroende information kunna markeras som inaktuell eller i behov av ny verifiering.

Exempel:

Ett godkänt testresultat för en tidigare kodrevision är fortfarande giltig historisk evidens, men utgör inte automatiskt verifiering av den aktuella revisionen.

### 6.5 Atomära övergångar

Relaterade uppdateringar av runtime state ska kunna committas som en sammanhängande tillståndsövergång.

Partiellt genomförda övergångar får inte presenteras som fullständigt etablerat state.

Externa operationer och interna state commits ska särskiljas. En extern sidoeffekt kan ha genomförts även om efterföljande state commit misslyckas.

Sådana situationer ska hanteras genom reconciliation, inte blind omexekvering.

---

## 7. Evidence Ledger

Historik och aktivt arbetstillstånd ska vara separata informationsrepresentationer.

Evidence Ledger ska bevara den evidens som krävs för spårbarhet, verifiering, återhämtning och diagnostik.

Exempel på information:

- Operationens identitet.
- Avsikt och tillhörande uppgiftssteg.
- Exekverande resurs.
- Verktyg och argument.
- Observerat resultat.
- Tidsmässiga relationer.
- Berörda entities och revisioner.
- Tillståndsövergångar.
- Fel, avbrott och osäkra sidoeffekter.

Stora verktygsresultat ska kunna representeras genom adresserbara artefakter istället för att dupliceras i efterföljande modellrequests.

Historik ska vara tillgänglig vid behov, men inte utgöra normal arbetskontext.

Retention, sekretess och åtkomst ska vara uttryckligt definierade.

> History describes what happened.  
> State describes what is currently known.  
> Context selects what the next execution resource needs to know.

---

## 8. Operation Contract

Alla exekveringsformer ska, där det är möjligt, använda ett gemensamt operationellt kontrakt.

Den logiska livscykeln består av:

**Intent → Action → Observation → Outcome → Progression**

### Intent

Beskriver varför operationen behöver utföras och vilket resultat den förväntas bidra till.

Intent etableras innan exekvering.

### Action

Den konkreta, auktoriserade operation som utförs av en exekveringsresurs.

### Observation

Det faktiska resultat som runtimen observerar.

Observationen ska i möjligaste mån registreras deterministiskt.

### Outcome

Operationens betydelse i relation till uppgiftens avsikt och acceptanskriterier.

Outcome kan etableras deterministiskt när resultatets betydelse redan är definierad. Semantisk tolkning får delegeras till en modell när det behövs.

### Progression

En verifierad förändring av uppgiftens arbetstillstånd.

Progression kan exempelvis bestå av:

- Ett genomfört delsteg.
- En etablerad observation.
- En verifierad implementation.
- En utesluten hypotes.
- En identifierad blockerare.
- Ett uppfyllt beroende.
- Ett tillstånd som möjliggör nästa operation.

En logisk operation kan omfatta flera verktygsanrop. Kontraktet ska inte tvinga fram onödig modellbaserad administration efter varje rutinmässigt anrop.

### Illustrativ representation

```yaml
operation:
  id: op_0042
  task_step: verify_implementation
  intent: Verify that the implementation satisfies the task contract
  executor: deterministic_tool
  action: run_tests
  input_snapshot: workspace_revision_17

observation:
  status: completed
  exit_code: 0
  passed: 120
  failed: 0
  evidence_ref: evidence_0042

outcome:
  status: verification_passed
  valid_for: workspace_revision_17

progression:
  transition: step_verified
  step: verify_implementation
```

Detta är en konceptuell representation, inte ett fastställt API- eller databasschema.

---

## 9. Execution Engine

Execution Engine ansvarar för att koordinera auktoriserade operationer oberoende av vilken exekveringsresurs som används.

### 9.1 Exekveringsformer

| Form | Typiskt användningsområde |
|---|---|
| Deterministisk synkron | Korta operationer med omedelbara beroenden |
| Deterministisk asynkron | Tester, builds, externa jobb och längre processer |
| Probabilistisk direkt | Beslut, analys och problemlösning |
| Probabilistisk isolerad | Avgränsade semantiska uppgifter med separat kontext |
| Probabilistisk parallell | Oberoende problem som kräver flera samtidiga intelligenta resurser |

Exekveringsform ska väljas utifrån uppgiftens behov, beroenden, risk, kostnad och tillgängliga resurser.

Deterministisk exekvering ska föredras där den är tillräcklig.

### 9.2 Maskinell progression

När nästa operation är entydigt definierad, auktoriserad och dess förutsättningar är uppfyllda ska runtimen kunna exekvera den utan ytterligare modellinvokation.

När nästa beslut kräver semantisk förståelse eller bedömning under osäkerhet ska relevant intelligensresurs involveras.

En modellinvokation ska inte vara ett obligatoriskt mellansteg mellan två deterministiskt relaterade operationer.

### 9.3 Beroenden

Operationer ska kunna uttrycka sina beroenden.

Oberoende operationer ska kunna exekveras parallellt när detta är säkert och resurseffektivt.

Beroende operationer får inte påbörjas innan deras definierade förutsättningar har uppfyllts.

Samtidiga operationer som påverkar samma resurs ska hanteras genom uttryckliga regler för samtidighet, revisioner och ägarskap.

---

## 10. Asynchronous Execution & Callbacks

Långvariga operationer ska kunna exekveras utan att blockera oberoende arbete.

En asynkron operation ska ha en identifierbar livscykel.

Illustrativa tillstånd:

- Queued
- Running
- Completed
- Failed
- Cancelled
- Unknown

Ett accepterat jobb är inte ett genomfört jobb.

En callback eller motsvarande completion event ska kunna:

1. Identifiera operationen.
2. Registrera dess faktiska resultat.
3. Relatera resultatet till rätt exekveringsförutsättningar.
4. Validera och uppdatera runtime state.
5. Utvärdera berörda beroenden.
6. Möjliggöra efterföljande operationer.

En callback ska inte automatiskt orsaka en modellinvokation.

Modellen ska endast involveras om det nya tillståndet skapar ett beslut som faktiskt kräver intelligens.

Completion events ska hanteras idempotent där det är möjligt. Dubbla eller försenade callbacks får inte skapa felaktig progression eller upprepade sidoeffekter.

Om inga operationer kan utföras innan ett väntande jobb avslutas ska exekveringen kunna invänta relevant händelse utan att generera onödiga modellanrop.

---

## 11. Isolated Intelligence & Sub-agents

Sub-agenter ska betraktas som alternativa intelligenta exekveringsresurser, inte som en obligatorisk del av varje arbetsflöde.

Isolerade exekveringskontexter är lämpliga när en uppgift:

- Kräver omfattande men avgränsad utforskning.
- Kan genomföras oberoende av huvudagentens aktuella problemlösning.
- Har ett tydligt resultatkontrakt.
- Kräver en annan modell eller annan specialisering.
- Kan parallelliseras utan att skapa oacceptabla samordningsproblem.

En sub-agent ska erhålla minsta tillräckliga kontext för sitt uppdrag.

Resultatet ska returneras genom ett definierat kontrakt med relevanta observationer, slutsatser, evidensreferenser och eventuella kvarstående osäkerheter.

Huvudagenten ska inte behöva konsumera sub-agentens fullständiga verktygshistorik.

Relevanta observationer ska däremot kunna införlivas i gemensamt runtime state efter validering.

Sub-agentens slutsatser är inte automatiskt auktoritativa fakta.

---

## 12. Runtime Librarian

Runtime Librarian ansvarar för att konstruera den minsta tillräckliga kontexten inför nästa intelligenta exekvering.

Bibliotekarien ska primärt projicera relevant aktuellt tillstånd, inte kontinuerligt rekonstruera tillståndet från historiska operationer.

### 12.1 Informationskällor

Bibliotekarien ska kunna använda:

- Task Contract.
- Auktoritativa instruktioner.
- Aktuell progression.
- Relevanta entity HEADs.
- Verifierade observationer.
- Aktiva hypoteser och blockerare.
- Väntande operationer och beroenden.
- Relevant långsiktig kunskap från Memory Engine.
- Adresserbar historisk evidens.

### 12.2 Selektiv projektion

Informationens existens i runtime state innebär inte att informationen ska finnas i varje modellrequest.

Urvalet ska styras av nästa operation, aktuell deluppgift, relevans, giltighet och kontextbudget.

En tidigare läst fil ska exempelvis inte injiceras i sin helhet enbart därför att den fortfarande är en känd entity.

### 12.3 Context Envelope

En möjlig logisk struktur:

**Stable context**

- System instructions.
- Applicable authority and constraints.
- Task objective.
- Relevant retrieved knowledge.

**Dynamic context**

- Current progression.
- Relevant entity state.
- Active findings and hypotheses.
- Active blockers.
- Pending operation dependencies.
- Necessary recent observations.
- Available execution capabilities.

Den stabila delen ska hållas stabil när det är möjligt, bland annat för att möjliggöra effektiv prefix-cache.

Den dynamiska delen ska hållas aktuell och begränsad.

### 12.4 Observation masking

Observation masking får användas som en kompletterande projektionsmekanism.

Äldre råa verktygsresultat kan ersättas med relevanta metadata, etablerade fynd och evidensreferenser.

Maskering får inte förstöra information som krävs för fortsatt arbete eller bryta leverantörens protokoll för tool calls och tool results.

### 12.5 Semantisk reducering

LLM-baserad reducering ska inte vara den primära mekanismen för att upprätthålla strukturerat operationellt tillstånd.

Semantisk syntes får användas där verklig informationsbearbetning kräver intelligens.

Redan strukturerade och etablerade fakta ska inte behöva extraheras upprepade gånger ur historiken.

---

## 13. Progression Controller

Progression Controller ansvarar för att hålla exekveringen orienterad mot det avsedda resultatet.

Progression ska baseras på verifierade tillståndsövergångar, inte på mängden producerad text, verktygsanrop eller förfluten tid.

### 13.1 Execution plan

Icke-triviala uppgifter ska kunna representeras som en ordnad eller beroendebaserad plan.

Varje steg ska ha ett identifierbart syfte och ett tillräckligt tydligt villkor för completion.

Planen är ett exekveringsstöd, inte en konkurrerande källa till auktoritet.

### 13.2 Completion

Ett steg får inte slutmarkeras enbart baserat på att ett verktyg returnerat ett resultat.

Completion ska knytas till uppfyllt stegkontrakt och relevant evidens.

En föreslagen completion ska kunna valideras deterministiskt där detta är möjligt.

### 13.3 Negative evidence

Negativa observationer ska behandlas som värdefull information.

Exempel:

- En nödvändig konfigurationsnyckel saknas.
- En undersökt hypotes har motbevisats.
- En sökning gav inga relevanta resultat.
- Ett tidigare försök misslyckades under identifierbara förutsättningar.

Negativ evidens ska kunna bevaras så länge dess förutsättningar är giltiga.

Detta minskar risken för att exekveringen återbesöker samma återvändsgränder efter kontextförändringar.

### 13.4 Loop detection

Runtimen ska kunna identifiera potentiellt utebliven progression.

Möjliga indikatorer:

- Upprepade ekvivalenta operationer.
- Upprepade undersökningar av samma blockerare.
- Samma hypotes utan ny relevant evidens.
- Återkommande fel under oförändrade förutsättningar.
- Upprepade tillstånd utan närmande till acceptanskriterierna.

Avsaknad av ändrade filer eller entities utgör inte i sig bevis på utebliven progression.

Read-only-arbete kan etablera nya observationer och successivt eliminera osäkerhet.

En upprepad operation kan vara legitim om relevanta förutsättningar har förändrats eller om en ny verifiering är motiverad.

### 13.5 Blocker handling

Blockerare ska representeras explicit och relateras till berörda uppgiftssteg och operationer.

En blockerare ska kunna beskriva:

- Vad som förhindrar fortsatt progression.
- Vilken evidens som etablerar blockeraren.
- Vilka förutsättningar som behöver förändras.
- Vilket arbete som fortfarande kan utföras oberoende av blockeraren.
- Om fortsatt exekvering kräver extern åtgärd.

Runtimen ska kunna skilja mellan tillfälligt väntande beroenden, återhämtningsbara fel och genuina blockerare.

---

## 14. Execution Lifecycle

Den övergripande exekveringsprocessen ska följa denna konceptuella livscykel:

### Phase 1 – Initialization

Etablera uppgiftskontrakt, auktoritet, tillgängliga resurser, relevant långsiktig kunskap och initialt arbetstillstånd.

### Phase 2 – Planning

Identifiera nödvändiga steg, acceptanskriterier och beroenden.

Planering ska resultera i exekverbart arbete, inte ytterligare planering.

### Phase 3 – Progression evaluation

Utvärdera aktuellt tillstånd och identifiera:

- Entydigt exekverbara operationer.
- Beslut som kräver intelligens.
- Väntande beroenden.
- Verifieringsbehov.
- Blockerare.
- Möjliga terminala tillstånd.

### Phase 4 – Context projection

Om intelligens behövs konstruerar bibliotekarien en relevant kontext för den valda intelligensresursen.

Deterministiska operationer behöver inte passera denna fas.

### Phase 5 – Dispatch

Validera operationens avsikt, behörighet, förutsättningar, budget och exekveringsform.

Starta operationen genom lämplig exekveringsresurs.

### Phase 6 – Observation & reconciliation

Registrera operationens observerade resultat.

Hantera revisioner, fel, osäkra sidoeffekter och eventuella samtidiga förändringar.

### Phase 7 – State transition

Validera och committa relevant observation, outcome och förändring av runtime state.

Bevara nödvändig evidens.

Återgå därefter till progression evaluation.

### Phase 8 – Finalization

Avsluta exekveringen när:

- Det avsedda resultatet har uppnåtts och verifierats.
- En genuin blockerare förhindrar återstående arbete.
- En behörighets- eller resursgräns kräver avslut.
- Användaren avbryter exekveringen.
- Ett fel omöjliggör säker fortsatt exekvering.

Slutrapporten ska skilja mellan exekveringens tekniska status och uppgiftens faktiska resultat.

---

## 15. Memory Engine Integration

Atomic Runtime State och Memory Engine har olika livscykler och informationsansvar.

Runtime State ansvarar primärt för den aktuella exekveringens operationella tillstånd.

Memory Engine ansvarar primärt för långsiktig, tillämpningsbar kunskap över turns och sessioner.

Den föreslagna arkitekturen ska återanvända befintliga Memory Engine-kontrakt där dessa är tillräckliga.

Långsiktig kunskapsextraktion ska inte dupliceras genom en parallell semantisk minnesmotor.

Relevanta operationella observationer, beslut och verifierade resultat ska kunna utgöra underlag för befintlig post-execution knowledge processing.

Tillfälligt arbetstillstånd ska inte automatiskt upphöjas till permanent kunskap.

---

## 16. Recovery & Continuity

Exekveringskontinuitet ska ägas av runtimen, inte av en specifik språkmodell eller en tidigare modellkonversation.

Efter avbrott ska en återupptagen exekvering kunna baseras på:

- Ursprungligt uppgiftskontrakt.
- Aktuell progression.
- Senast committat runtime state.
- Relevanta entity-revisioner.
- Väntande och avslutade operationer.
- Kända blockerare.
- Oavklarade eller osäkra sidoeffekter.

Återhämtning ska inte kräva att hela den tidigare exekveringshistoriken återskapas i modellens kontext.

Modellbyte ska kunna ske vid säkra exekveringsgränser när den nya resursen uppfyller operationens kapabilitetskrav.

---

## 17. Arkitekturella invariants

1. Ingen observation blir ett verifierat faktum utan tillräcklig grund.
2. Ingen hypotes får implicit upphöjas till auktoritativ sanning.
3. Ingen operation får förändra uppgiftens auktoriserade scope.
4. Ingen completion får etableras utan uppfyllt completion-kontrakt.
5. Ingen asynkron operation får behandlas som slutförd innan dess resultat etablerats.
6. Inaktuella resultat får inte presenteras som aktuell verifiering.
7. Osäkra sidoeffekter får inte omexekveras utan reconciliation.
8. Historisk evidens och aktuell projektion ska hållas åtskilda.
9. Ingen modell får vara ensam bärare av exekveringskontinuitet.
10. Deterministiskt tillräckliga operationer ska inte kräva artificiella modellbaserade mellansteg.
11. Kontextbudgetar får inte åsidosätta uppgiftskontraktets nödvändiga information.
12. Nya mekanismer får inte skapa konkurrerande informationsägarskap.
13. Observerad progression ska skiljas från modellens bedömning av progression.
14. Diagnostik och observability får inte bli auktoritativa exekveringskällor.

---

## 18. Empirical Verification

Arkitekturens förväntade förbättringar är hypoteser tills de har verifierats empiriskt.

Följande mätvärden bör användas vid jämförelse med befintlig implementation:

| Mätvärde | Syfte |
|---|---|
| Verified task completion rate | Faktisk förmåga att uppnå avsett resultat |
| Cost per accepted outcome | Total resurseffektivitet |
| Total execution duration | Tid till verifierat resultat |
| Model invocation count | Behov av probabilistisk exekvering |
| Context size distribution | Kontextvolym och stabilitet |
| Reduction invocation count | Beroende av semantisk rekonstruktion |
| Repeated operation count | Redundant exekvering |
| Time from blocker discovery to resolution or escalation | Blockerhantering |
| Stale evidence incidents | Giltighetskontroll |
| Recovery success rate | Exekveringskontinuitet |
| Runtime overhead | Kostnaden för den deterministiska infrastrukturen |
| Prefix-cache effectiveness | Faktisk cacheekonomi |

Jämförelser ska genomföras med kontrollerade uppgifter, jämförbara resurser, dokumenterade förutsättningar och identiska acceptanskriterier.

Minskad kontextstorlek eller färre modellanrop får inte betraktas som framgång om kvaliteten på det verifierade resultatet samtidigt försämras.

---

## 19. Implementation Strategy

Innan implementation påbörjas ska befintlig A008-arkitektur inventeras mot det föreslagna ansvars- och informationskontraktet.

För varje befintlig mekanism ska det fastställas om den ska:

- Bevaras.
- Återanvändas.
- Anpassas.
- Förenas med annan funktionalitet.
- Ersättas.
- Avvecklas.

Särskilt relevanta befintliga mekanismer är Task Workflow, Runtime Tool Context, Working Context, Continuation State, checkpoints, verktygsjournaler och Memory Engine.

En möjlig utvecklingsordning är:

1. Etablera empirisk baseline.
2. Definiera operationellt kontrakt och informationsägarskap.
3. Etablera minsta nödvändiga strukturerade runtime state.
4. Införa selektiv kontextprojektion.
5. Verifiera progression och blockerhantering.
6. Etablera gemensam exekveringslivscykel för synkrona och asynkrona operationer.
7. Integrera isolerade och parallella intelligensresurser där behovet motiverar det.
8. Verifiera återhämtning, modelloberoende och resurseffektivitet.
9. Avveckla ersatta mekanismer.

Ordningen är preliminär och ska fastställas genom dokumenterad arkitektur- och beroendeanalys.

Inga nya permanenta komponenter, databasobjekt eller abstraktioner ska införas enbart därför att de förekommer i den konceptuella modellen.

---

## 20. Avgränsningar och öppna designfrågor

Följande är ännu inte fastställda:

- Minsta tillräckliga entity-modell.
- Fysisk representation av revisioner och evidens.
- Transaktions- och persistensstrategi.
- Modell för beroenden och invalidation.
- Gränser för deterministisk progression.
- Semantisk outcome-representation.
- Relevansurval och kontextbudgetering.
- Loopdetekteringens regler och tröskelvärden.
- Samtidighets- och resurskoordinering.
- Callback- och återhämtningskontrakt.
- Migrering från befintlig exekveringsmodell.

Dessa frågor ska undersökas separat och avgöras utifrån faktisk nödvändighet.

---

## 21. Target State

A008 ska fungera som en tillståndsdriven, händelseorienterad och kontrollerat autonom exekveringsmiljö.

Runtimen ska kunna bevara kontinuitet, hantera beroenden, koordinera resurser och upprätthålla ett aktuellt arbetstillstånd utan att kontinuerligt köpa probabilistisk intelligens för deterministiskt lösbara problem.

Intelligenta resurser ska tillföra förståelse och problemlösning där sådan behövs.

Exekveringsmotorn ska hantera resten.

> When execution becomes abundant, direction becomes everything.
>
> Intelligence determines the direction when direction is uncertain.  
> The runtime maintains the continuity.
