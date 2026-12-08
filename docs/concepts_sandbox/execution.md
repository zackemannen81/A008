ACME innehåller två olika exekveringsmotorer:
Motor	Ansvar
ModelExecutionEngine	Exekverar ett färdigställt modellanrop, oberoende av provider.
ExecutionEngine	Genomför en avgränsad domänuppgift med kontrakt, state, memory, validering och persistens.

A008 använder redan den första genom ACME:s inbäddade model-runtime. Men den andra motorn och de generiska komponenterna bakom den innehåller funktionalitet som är direkt relevant för vår nya arkitektur.

Vi ska alltså inte börja bygga en ny state engine, evidenshantering eller återhämtningsmekanism utan att först undersöka vad ACME redan erbjuder.

Källor: ACME README, ADR-0053 – Model-only execution runtime, ADR-0055 – Embedded runtime.
1. Atomic Runtime State – det här finns faktiskt redan i ACME
Det här är det mest intressanta fyndet.

I packages/core/src/state.ts finns följande kontrakt:
export interface StateSnapshot<TState> {
  readonly entityId: EntityId;
  readonly namespace: Namespace;
  readonly schemaVersion: string;
  readonly revision: number;
  readonly value: TState;
  readonly valueHash: string;
  readonly createdAt: IsoTimestamp;
  readonly executionId: ExecutionId;
}


Och:
export interface StateTransition<TDelta> {
  readonly transitionId: string;
  readonly operationKey: string;
  readonly entityId: EntityId;
  readonly namespace: Namespace;
  readonly fromRevision: number;
  readonly toRevision: number;
  readonly deltaSchemaVersion: string;
  readonly delta: TDelta;
  readonly previousHash: string | null;
  readonly nextHash: string;
  readonly executionId: ExecutionId;
  readonly createdAt: IsoTimestamp;
}


Entity. Revision. Delta. Hash. Transition. Execution identity.

Det är ju i princip fundamentet för den Git-inspirerade modell vi brainstormat fram!

Dessutom finns en befintlig PureStateEngine som:
- Validerar förväntad revision mot aktuell revision.
- Kontrollerar identitet och namespace.
- Verifierar föregående states hash.
- Validerar delta mot ett versionshanterat schema.
- Applicerar en domänspecifik deterministisk reducer.
- Kontrollerar det resulterande tillståndets invariants.
- Förbereder nästa snapshot och tillståndsövergång.
Det betyder inte att den redan implementerar vår önskade operationella entity-modell eller en effektiv fillagring med base + diff. Men den generiska mekanismen för revisionerade tillståndsövergångar finns.

Källor: state.ts, state-engine.ts.
2. Vad vi potentiellt kan återanvända
Behov i nya A008	Befintlig ACME-funktionalitet	Bedömning
Model execution	ModelExecutionEngine	Används redan
Provider routing	RoutedModelGateway	Används redan
Streaming och cancellation	ModelExecuteOptions	Används redan
Request identity	Request keys och fingerprints	Finns
Entity HEAD	StateSnapshot	Kandidat
Atomära deltas	StateTransition	Kandidat
State validation	PureStateEngine	Kandidat
Atomär persistens	Unit of Work / CAS	Kandidat
Replay och recovery	Recorded execution evidence	Kandidat
Completion events	Transactional Outbox	Kandidat
Structured outputs	Response Pipeline	Kandidat
Empirisk verifiering	ScenarioRunner / Evaluation	Kandidat
Operation scheduler	Domänövergripande scheduler	Behöver utformas
Runtime Librarian	Selektiv intra-turn-projektion	Behöver utformas
Progression Controller	Agentisk progression	Behöver utformas

Med kandidat menar jag att funktionaliteten existerar och är arkitekturellt relevant, men att dess lämplighet för direkt återanvändning ännu inte är fastställd.
3. ACME:s Outbox är särskilt intressant för callbacks
ACME har redan en implementation av Transactional Outbox.

Den innehåller bland annat:
- Persistenta domänhändelser.
- Atomär leasing av väntande händelser.
- Lease expiration.
- Klassificering av leveransutfall.
- Retry-policy.
- Redrive av misslyckade leveranser.
- At-least-once delivery.
Och det finns en väldigt viktig kommentar i implementationen:
// Transports live in composition roots,
// never in core (ADR-0018).


ACME äger mekanismen, men konsumenten äger schemaläggningen.

Det ligger helt i linje med vårt tänkta upplägg där en completion event uppdaterar state och möjliggör nästa operation, utan att nödvändigtvis orsaka en modellinvokation.
#chatgpt-mermaid-_r_u2g_{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14px;fill:rgb(255, 255, 255);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-_r_u2g_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_u2g_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_u2g_ .error-icon{fill:rgba(255, 255, 255, 0.03137254901960784);}#chatgpt-mermaid-_r_u2g_ .error-text{fill:rgb(255, 255, 255);stroke:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-_r_u2g_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-_r_u2g_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-_r_u2g_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-_r_u2g_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-_r_u2g_ .marker{fill:rgba(255, 255, 255, 0.4980392156862745);stroke:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u2g_ .marker.cross{stroke:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u2g_ svg{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14px;}#chatgpt-mermaid-_r_u2g_ p{margin:0;}#chatgpt-mermaid-_r_u2g_ .label{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ .cluster-label text{fill:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ .cluster-label span{color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-_r_u2g_ .label text,#chatgpt-mermaid-_r_u2g_ span{fill:rgb(255, 255, 255);color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ .node rect,#chatgpt-mermaid-_r_u2g_ .node circle,#chatgpt-mermaid-_r_u2g_ .node ellipse,#chatgpt-mermaid-_r_u2g_ .node polygon,#chatgpt-mermaid-_r_u2g_ .node path{fill:rgb(26, 40, 61);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ .rough-node .label text,#chatgpt-mermaid-_r_u2g_ .node .label text,#chatgpt-mermaid-_r_u2g_ .image-shape .label,#chatgpt-mermaid-_r_u2g_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-_r_u2g_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ .rough-node .label,#chatgpt-mermaid-_r_u2g_ .node .label,#chatgpt-mermaid-_r_u2g_ .image-shape .label,#chatgpt-mermaid-_r_u2g_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-_r_u2g_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-_r_u2g_ .root .anchor path{fill:rgba(255, 255, 255, 0.4980392156862745)!important;stroke-width:0;stroke:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u2g_ .arrowheadPath{fill:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u2g_ .edgePath .path{stroke:rgba(255, 255, 255, 0.4980392156862745);stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ .flowchart-link{stroke:rgba(255, 255, 255, 0.4980392156862745);fill:none;}#chatgpt-mermaid-_r_u2g_ .edgeLabel{background-color:rgba(24, 24, 24, 1);text-align:center;}#chatgpt-mermaid-_r_u2g_ .edgeLabel p{background-color:rgba(24, 24, 24, 1);}#chatgpt-mermaid-_r_u2g_ .edgeLabel rect{opacity:0.5;background-color:rgba(24, 24, 24, 1);fill:rgba(24, 24, 24, 1);}#chatgpt-mermaid-_r_u2g_ .labelBkg{background-color:rgba(24, 24, 24, 0.5);}#chatgpt-mermaid-_r_u2g_ .cluster rect{fill:rgba(255, 255, 255, 0.03137254901960784);stroke:rgba(255, 255, 255, 0.082);stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ .cluster text{fill:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ .cluster span{color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:12px;background:rgba(255, 255, 255, 0.03137254901960784);border:1px solid rgba(255, 255, 255, 0.082);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-_r_u2g_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u2g_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-_r_u2g_ .icon-shape,#chatgpt-mermaid-_r_u2g_ .image-shape{background-color:rgba(24, 24, 24, 1);text-align:center;}#chatgpt-mermaid-_r_u2g_ .icon-shape p,#chatgpt-mermaid-_r_u2g_ .image-shape p{background-color:rgba(24, 24, 24, 1);padding:2px;}#chatgpt-mermaid-_r_u2g_ .icon-shape .label rect,#chatgpt-mermaid-_r_u2g_ .image-shape .label rect{opacity:0.5;background-color:rgba(24, 24, 24, 1);fill:rgba(24, 24, 24, 1);}#chatgpt-mermaid-_r_u2g_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-_r_u2g_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-_r_u2g_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].node rect,#chatgpt-mermaid-_r_u2g_ [data-look="neo"].cluster rect,#chatgpt-mermaid-_r_u2g_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-_r_u2g_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-_r_u2g_-gradient);stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-_r_u2g_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-_r_u2g_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u2g_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-_r_u2g_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u2g_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(232, 232, 232);}#chatgpt-mermaid-_r_u2g_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(232, 232, 232);}#chatgpt-mermaid-_r_u2g_ .node tspan[font-weight="normal"],#chatgpt-mermaid-_r_u2g_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-_r_u2g_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(19, 19, 19);stroke:rgb(47, 47, 47);stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ .node rect,#chatgpt-mermaid-_r_u2g_ .node circle,#chatgpt-mermaid-_r_u2g_ .node ellipse,#chatgpt-mermaid-_r_u2g_ .node polygon,#chatgpt-mermaid-_r_u2g_ .node path{fill:rgb(24, 24, 24);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-_r_u2g_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-_r_u2g_ .mermaid-decision .label-container{fill:rgb(19, 19, 19);stroke:rgb(47, 47, 47);stroke-dasharray:2,2;}#chatgpt-mermaid-_r_u2g_ .edgePaths .flowchart-link{stroke:rgba(255, 255, 255, 0.498);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-_r_u2g_ .marker{fill:rgba(255, 255, 255, 0.498);stroke:rgba(255, 255, 255, 0.498);}#chatgpt-mermaid-_r_u2g_ :root{--mermaid-font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}Async operationCompletion eventValidate observationAtomic commitRuntime StateTransactional OutboxEvent dispatcherProgression ControllerNext action?Execute operationInvoke ACME Model RuntimeAwait dependencyDeterministicIntelligence requiredWaiting





ACME:s Outbox hanterar redan committade domänhändelser. Den är däremot inte en färdig scheduler eller generell callbackmotor för A008:s externa verktyg. Diagrammet visar hur mekanismen skulle kunna användas.

Källa: outbox.ts.
4. Vi utnyttjar sannolikt inte hela ACME:s model-runtime idag
Jag hittade ytterligare två intressanta saker i A008:s befintliga adapter.

Request identity

I embedded-acme-chat-transport.ts används som standard:
this.#requestKey = options.requestKey ?? randomUUID;


ACME har redan stöd för att återanvända ett tidigare etablerat modellresultat när samma request key och fingerprint återkommer och nödvändig response evidence finns bevarad.

Om vi istället kan etablera en stabil identitet för varje logisk modelloperation skulle vi potentiellt kunna utnyttja ACME:s återhämtningsmekanism bättre.

Illustrativt:
run_id: run_001
operation_id: op_0042
invocation_id: invocation_001
request_key: run_001/op_0042/invocation_001


Samma logiska invocation kan då identifieras vid återhämtning. En avsiktligt ny invocation får en ny identitet.

Persistens

ACME:s createAcmeModelRuntime() accepterar ett injicerat repository:
export interface AcmeModelRuntimeOptions {
  readonly config: AcmeModelRuntimeConfig;
  readonly repository?: ModelExecutionRepository;
  readonly ids?: IdGenerator;
  readonly now?: () => string;
  // ...
}


Men A008:s befintliga adapter skapar runtimen utan att injicera något repository:
this.#runtime = this.#runtimeFactory({
  config,
  openAiTransport: this.#providerTransport,
  chatCompletionsTransport: this.#providerTransport,
});


Den granskade ACME-koden använder då ett in-memory repository som default.

Det innebär att vi bör undersöka hur mycket av ACME:s persistenta modellexekvering, idempotens och återhämtningsfunktionalitet A008 faktiskt utnyttjar idag.

Vi ska dock inte införa ytterligare en permanent databas slentrianmässigt. Informationsägarskap och persistensstrategi måste definieras först.

Källor: A008 Embedded ACME Transport, ACME Model Runtime.
5. Föreslagen arkitektur med ACME integrerat
#chatgpt-mermaid-_r_u3h_{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14px;fill:rgb(255, 255, 255);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-_r_u3h_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_u3h_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_u3h_ .error-icon{fill:rgba(255, 255, 255, 0.03137254901960784);}#chatgpt-mermaid-_r_u3h_ .error-text{fill:rgb(255, 255, 255);stroke:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-_r_u3h_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-_r_u3h_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-_r_u3h_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-_r_u3h_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-_r_u3h_ .marker{fill:rgba(255, 255, 255, 0.4980392156862745);stroke:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u3h_ .marker.cross{stroke:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u3h_ svg{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14px;}#chatgpt-mermaid-_r_u3h_ p{margin:0;}#chatgpt-mermaid-_r_u3h_ .label{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ .cluster-label text{fill:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ .cluster-label span{color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-_r_u3h_ .label text,#chatgpt-mermaid-_r_u3h_ span{fill:rgb(255, 255, 255);color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ .node rect,#chatgpt-mermaid-_r_u3h_ .node circle,#chatgpt-mermaid-_r_u3h_ .node ellipse,#chatgpt-mermaid-_r_u3h_ .node polygon,#chatgpt-mermaid-_r_u3h_ .node path{fill:rgb(26, 40, 61);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ .rough-node .label text,#chatgpt-mermaid-_r_u3h_ .node .label text,#chatgpt-mermaid-_r_u3h_ .image-shape .label,#chatgpt-mermaid-_r_u3h_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-_r_u3h_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ .rough-node .label,#chatgpt-mermaid-_r_u3h_ .node .label,#chatgpt-mermaid-_r_u3h_ .image-shape .label,#chatgpt-mermaid-_r_u3h_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-_r_u3h_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-_r_u3h_ .root .anchor path{fill:rgba(255, 255, 255, 0.4980392156862745)!important;stroke-width:0;stroke:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u3h_ .arrowheadPath{fill:rgba(255, 255, 255, 0.4980392156862745);}#chatgpt-mermaid-_r_u3h_ .edgePath .path{stroke:rgba(255, 255, 255, 0.4980392156862745);stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ .flowchart-link{stroke:rgba(255, 255, 255, 0.4980392156862745);fill:none;}#chatgpt-mermaid-_r_u3h_ .edgeLabel{background-color:rgba(24, 24, 24, 1);text-align:center;}#chatgpt-mermaid-_r_u3h_ .edgeLabel p{background-color:rgba(24, 24, 24, 1);}#chatgpt-mermaid-_r_u3h_ .edgeLabel rect{opacity:0.5;background-color:rgba(24, 24, 24, 1);fill:rgba(24, 24, 24, 1);}#chatgpt-mermaid-_r_u3h_ .labelBkg{background-color:rgba(24, 24, 24, 0.5);}#chatgpt-mermaid-_r_u3h_ .cluster rect{fill:rgba(255, 255, 255, 0.03137254901960784);stroke:rgba(255, 255, 255, 0.082);stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ .cluster text{fill:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ .cluster span{color:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:12px;background:rgba(255, 255, 255, 0.03137254901960784);border:1px solid rgba(255, 255, 255, 0.082);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-_r_u3h_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(255, 255, 255);}#chatgpt-mermaid-_r_u3h_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-_r_u3h_ .icon-shape,#chatgpt-mermaid-_r_u3h_ .image-shape{background-color:rgba(24, 24, 24, 1);text-align:center;}#chatgpt-mermaid-_r_u3h_ .icon-shape p,#chatgpt-mermaid-_r_u3h_ .image-shape p{background-color:rgba(24, 24, 24, 1);padding:2px;}#chatgpt-mermaid-_r_u3h_ .icon-shape .label rect,#chatgpt-mermaid-_r_u3h_ .image-shape .label rect{opacity:0.5;background-color:rgba(24, 24, 24, 1);fill:rgba(24, 24, 24, 1);}#chatgpt-mermaid-_r_u3h_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-_r_u3h_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-_r_u3h_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].node rect,#chatgpt-mermaid-_r_u3h_ [data-look="neo"].cluster rect,#chatgpt-mermaid-_r_u3h_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-_r_u3h_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-_r_u3h_-gradient);stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-_r_u3h_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-_r_u3h_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u3h_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-_r_u3h_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_u3h_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(232, 232, 232);}#chatgpt-mermaid-_r_u3h_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(232, 232, 232);}#chatgpt-mermaid-_r_u3h_ .node tspan[font-weight="normal"],#chatgpt-mermaid-_r_u3h_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-_r_u3h_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(19, 19, 19);stroke:rgb(47, 47, 47);stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ .node rect,#chatgpt-mermaid-_r_u3h_ .node circle,#chatgpt-mermaid-_r_u3h_ .node ellipse,#chatgpt-mermaid-_r_u3h_ .node polygon,#chatgpt-mermaid-_r_u3h_ .node path{fill:rgb(24, 24, 24);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-_r_u3h_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-_r_u3h_ .mermaid-decision .label-container{fill:rgb(19, 19, 19);stroke:rgb(47, 47, 47);stroke-dasharray:2,2;}#chatgpt-mermaid-_r_u3h_ .edgePaths .flowchart-link{stroke:rgba(255, 255, 255, 0.498);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-_r_u3h_ .marker{fill:rgba(255, 255, 255, 0.498);stroke:rgba(255, 255, 255, 0.498);}#chatgpt-mermaid-_r_u3h_ :root{--mermaid-font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}#chatgpt-mermaid-_r_u3h_ .existing rect{fill:rgb(40, 124, 101)!important;color:rgb(255, 255, 255)!important;stroke:rgb(32, 99, 79)!important;}#chatgpt-mermaid-_r_u3h_ .existing polygon{fill:rgb(40, 124, 101)!important;color:rgb(255, 255, 255)!important;stroke:rgb(32, 99, 79)!important;}#chatgpt-mermaid-_r_u3h_ .existing ellipse{fill:rgb(40, 124, 101)!important;color:rgb(255, 255, 255)!important;stroke:rgb(32, 99, 79)!important;}#chatgpt-mermaid-_r_u3h_ .existing circle{fill:rgb(40, 124, 101)!important;color:rgb(255, 255, 255)!important;stroke:rgb(32, 99, 79)!important;}#chatgpt-mermaid-_r_u3h_ .existing path{fill:rgb(40, 124, 101)!important;color:rgb(255, 255, 255)!important;stroke:rgb(32, 99, 79)!important;}#chatgpt-mermaid-_r_u3h_ .existing tspan{fill:rgb(255, 255, 255)!important;}#chatgpt-mermaid-_r_u3h_ .proposed rect{fill:rgb(37, 99, 166)!important;color:rgb(255, 255, 255)!important;stroke:rgb(25, 77, 133)!important;}#chatgpt-mermaid-_r_u3h_ .proposed polygon{fill:rgb(37, 99, 166)!important;color:rgb(255, 255, 255)!important;stroke:rgb(25, 77, 133)!important;}#chatgpt-mermaid-_r_u3h_ .proposed ellipse{fill:rgb(37, 99, 166)!important;color:rgb(255, 255, 255)!important;stroke:rgb(25, 77, 133)!important;}#chatgpt-mermaid-_r_u3h_ .proposed circle{fill:rgb(37, 99, 166)!important;color:rgb(255, 255, 255)!important;stroke:rgb(25, 77, 133)!important;}#chatgpt-mermaid-_r_u3h_ .proposed path{fill:rgb(37, 99, 166)!important;color:rgb(255, 255, 255)!important;stroke:rgb(25, 77, 133)!important;}#chatgpt-mermaid-_r_u3h_ .proposed tspan{fill:rgb(255, 255, 255)!important;}Execution ResourcesACME · Reusable Execution SubstrateA008 · Cognitive & Operational RuntimeLLM providersDeterministic toolsAsync jobsIsolated AI workersModelExecutionEngineRoutedModelGatewayValidation primitivesStateEngineUnit of WorkExecution EvidenceRevisioned StateOutboxTask ContractProgression ControllerRuntime LibrarianIntelligence Resource PolicyOperation DispatcherOperational Domain RulesLong-term Memory EngineUser objectiveIntelligence requiredKnown operationCompletion eventCompletion event






Befintlig mekanism eller återanvändningskandidat

Nytt eller omarbetat A008-ansvar

Det här är en möjlig logisk komposition, inte ett beslut om att flytta A008:s persistens till ACME eller använda dess befintliga Unit of Work oförändrad.
6. En viktig arkitekturell gräns
Jag skulle absolut inte göra ACME till en agentruntime.
ACME	A008
Hur ett modellanrop exekveras	Varför ett modellanrop behövs
Provider-routing	Modellvalsstrategi
Mekanism för state transitions	Operationell betydelse av transitions
Valideringsmekanismer	Domänspecifika invariants
Persistensmekanismer	Informationsägarskap
Event delivery	Progression och scheduling
Replay-mekanismer	Uppgiftskontinuitet
Evaluation primitives	Uppgiftens acceptanskriterier

Vi bör alltså undersöka om A008:s operationella state kan representeras som en domän ovanpå ACME:s generiska state-mekanismer, utan att för den skull behöva använda hela ACME:s domänbaserade ExecutionEngine.

Det skulle också vara helt i linje med ACME:s ursprungliga ambition att vara domänneutralt.
7. Vad detta betyder för arkitekturutkastet
Jag skulle lägga till en obligatorisk förstudie innan vi börjar definiera nya komponenter:

ACME Capability Mapping & Reuse Analysis

För varje behov i den nya exekveringsmodellen ska vi fastställa:
1. Finns mekanismen redan i A008?
2. Finns mekanismen redan i ACME?
3. Kan befintlig implementation återanvändas oförändrad?
4. Krävs anpassning eller ett generellt utökat kontrakt?
5. Är en ny implementation faktiskt nödvändig?
6. Vilken befintlig funktionalitet kan därefter avvecklas?
En versionsdetalj att vara medveten om: A008:s aktuella package.json refererar till acme-engine@^0.1.7, medan ACME-repots granskade README beskriver 0.1.5