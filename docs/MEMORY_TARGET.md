# Memory — aktuell överenskommen målbild

Status: Approved target; implementation is not implied
Datum: 2026-12-11
Beslutsägare: Rickard, genom uttryckliga beslut i ägardialogen
Dokumentationsuppgift: A008-0232

Detta är den aktuella sammanställningen av godkänd funktionell målbild för minne.
Den är ett normativt kapitel till [CURRENT_MEMORY_MODEL](CURRENT_MEMORY_MODEL.md),
under PC-LF-03/07/10 och [ADR 0067](adr/0067-memory-target-and-usage.md).
Vid motsägelse gäller preciseringarna här för de uttryckligen behandlade frågorna.
Övriga krav i målmodellen kvarstår. [CURRENT_STATUS](CURRENT_STATUS.md) beskriver
vad som finns; [schemaförslaget](concepts_sandbox/A008-0232_memory-schema-proposal.md)
är endast Proposed. Inget i detta dokument är migrations- eller driftsättningstillstånd.

## M01. Två lager

**Memory-engine** äger kunskap och interna kopplingar: identitet, objekt,
sammanhang, klassificering, ursprung, förändringar, konflikter och livscykel.
**Runtime-projection/context_envelope** innehåller det mottagaren behöver förstå
och använda för uppgiften. Databasens interna komplexitet ska inte belasta modellen.

Motor och projektion behåller en exakt intern koppling. Databas-ID:n, tekniska
workspace-ID:n, indexfält, styrkevärden och lagringsstrukturer följer inte med som
kunskapsinnehåll. Begripliga namn, sökvägar, tider, källuppgifter och förbehåll får
följa med när de behövs. Tillfälliga positionsreferenser är tillåtna i kontrollagret
för att ange användning; de är inte beständiga identiteter.

## M02. Betydelse vid konsumtion

Kopplingen mellan ett påstående, rätt objekt och rätt sammanhang finns i motorn.
Retrieval sammanställer en självbärande projektion från etablerade kopplingar;
den får inte gissa saknade relationer. Kunskap behöver vara självbärande vid
konsumtion, inte genom att samma projektnamn/sökväg upprepas i varje lagrad rad.

Exempel: påståendet om villkorade patchar, objektet `patch_scripts/series/series`
och projektet Thorium binds internt. Modellen får en formulering som anger vilket
projekts patchserie uppgiften gäller, med relevant osäkerhet. Två projekts `docs/`
eller två personer med samma namn får inte sammanblandas.

## M03. Informationsbehov, inte fastställda posttyper

Minnet ska kunna bära egenskaper, aktuella tillstånd, planer, inträffade händelser,
historik, ursprung och information för handling/kontroll (t.ex. kod- och handoffvägar).
Dessa behov bestämmer ännu inte tabeller, klasser eller ett universellt JSON-format.
Olösta påståenden får finnas utan att fabricera ett säkert current state.

## M04. Relevant och tillräcklig retrieval

Retrieval väljer tillräcklig relevant kunskap, inte största möjliga mängd träffar.
Aktuellt tillstånd, relevant historik och källkvalifikationer kan kombineras.
Historik följer med när frågan eller förståelsen behöver den, inte rutinmässigt.
Både information som besvarar frågan och som hjälper modellen undersöka den kan
vara relevant. Tags, domains, scope och associationer hjälper urval; de avgör inte
identitet, åtkomst eller sanningshalt på egen hand.

Exempel: ”Är refaktoreringen klar?” kan behöva aktuellt resultat. ”Hade vi planerat
den?” kan behöva både planeringen i oktober och genomförandet i december.
En sökväg till handoffen kan behövas för kontroll. Dessa är illustrativa exempel,
inte registrerade fakta om genomförda projekt.

## M05. Kontroll och källstöd

Modellen avgör verifieringsbehovet utifrån uppgiften och tillgängliga källor.
Ett personnamn kan besvaras ur minnet; en kodbas kan kontrolleras när det behövs.
Minnet beskriver vad systemet känner till och garanterar inte oförändrad verklighet.
En assistents sammanfattning får bli beständig kunskap; ursprunget ska bevaras.
Det är inte automatiskt likvärdigt med en direkt filobservation.
Minnesstyrka, certainty, källstöd och källans tillförlitlighet behåller olika betydelser.

## M06. Tillstånd och atomiska förändringar

Extraction identifierar vilken etablerad uppgift informationen gäller och om det
är ny kunskap, användning/bekräftelse, faktisk förändring, rättelse eller konflikt.
Memory-engine äger validering och atomisk tillämpning. Samma information ska inte
skapa en dubblett eller ny tillståndsövergång bara för att den nämns igen.

När ett tillstånd ersätts bevaras den gamla uppgiften som History och den nya blir
State när den är tillämplig. Förändringen, dess kopplingar och underlag ska hänga
samman även efter avbrott. Att påståendet är nyligen registrerat gör inte ett
historiskt eller framtida påstående till nutida state.

## M07. History och rättelser

History betyder **vad minnet tidigare innehöll**, inte automatiskt vad som tidigare
var sant. Även felaktiga tillstånd bevaras där med kända rättelser och samband.
Verklig förändring och rättelse av tidigare fel ska kunna skiljas åt. Om orsaken
till skillnaden inte kan fastställas ska den kunna vara uttryckligen okänd.

En tidigare felaktig uppgift får inte projiceras ensam som ett historiskt faktum
när en relevant rättelse är känd. Rättelsen måste följa med eller uttryckas i
projektionen. Ett olöst påstående utan State är fortfarande evidens; History
betyder inte att alla källpåståenden måste ha varit current.

## M08. Tid

Skilj när något faktiskt hände/gällde från när informationen blev känd.
Okänd händelsetid förblir okänd. Upptäcktstid får inte fylla den luckan.
Ett känt datum utan klockslag får inte omvandlas till påhittad sekundprecision.
Exempel: ”Arbetet är klart, slutdatum okänt; konstaterat den 11 december 2026.”

## M09. Konflikter

Oförenliga uppgifter om samma objekt, egenskap och överlappande avsedd tid kan
bilda en explicit olöst konflikt. Olika objekt/tider kan i stället förklara
skillnaden. Okänd tid betyder att överlappning kan vara oklar; den ska inte hittas på.

Båda/alla deltagande uppgifter och deras ursprung bevaras. `Contested` är en annan
dimension än State/History och Active/Dormant. Det är ingen tredje ersättare för
alla dessa statusar. En omstridd sakfråga presenteras som konflikt, inte som en
obestridd vinnare. Senaste registrering, högst strength eller motpartens dormancy
löser inte konflikten. Relevant retrieval måste bevara den kända motsägelsen även
när en deltagare annars skulle filtreras bort.

Modellen får bedöma underlaget. Ett avgörande måste kopplas till uttrycklig rättelse,
observation eller annan relevant källa. Otillräckligt underlag lämnar konflikten
öppen. Extraction identifierar kandidater; motorn tillämpar avgörandet atomiskt
med bevarad historia och grund. Uppgifterna kan behöva rättas, tidsavgränsas eller
kopplas till olika objekt. Någon automatisk poängbaserad sanningsdomare är inte beslutad.

## M10. Active/Dormant och återkomst

State/History beskriver kunskapens roll. Active/Dormant beskriver tillgänglighet
utifrån livscykel. En aktuell uppgift kan vara dormant utan att bli historisk/falsk.
Enbart bred tag/domain-match gör inte dormant kunskap till ordinary context.

Dormant kunskap kan bli tillgänglig genom:
1. En relevant koppling till ett hämtat aktivt minne.
2. En direkt efterfrågan på just den kunskapen.

Att hittas eller inkluderas i context ändrar inte styrkan. Faktisk användning ger
reinforcement; när styrkan når aktiveringströskeln blir minnet active. En användning
behöver inte räcka. Alla grannar förstärks inte för att en post används.
Exakta relevansgränser, expansionsdjup och numeriska policyvärden är inte nya beslut här.
Kravet att visa nödvändiga rättelser/konflikter får inte rundas genom decay-filter.

## M11. Faktisk användning under hela körningen

Kunskap som bidrar till svar, beslut, kontroll eller nästa handling ska kunna
förstärkas även om den aldrig nämns i slutsvaret. Exempel: ett minne hjälper
modellen hitta rätt fil. Att posten bara var synlig räcker inte.

Modellen lämnar strukturerade användningsmarkeringar i **ordinarie modellflöde**.
Inget separat externt modellanrop införs för att eftertolka användningen.
Detta förbud gäller användningsidentifiering, inte ett allmänt förbud mot befintlig
extraction av ny kunskap eller övriga semantiska operationer.

Markeringarna refererar till tillfälliga positioner inom rätt projektion. Runtime
binder markeringen till den projektion och det anrop som faktiskt visades; post 2
får inte avse en senare omordnad lista. Runtime samlar signaler genom hela körningen.
Memory-engine validerar kopplingar, förhindrar dubbel förstärkning för samma
förekomst och utför livscykeluppdateringen. Exponerad kunskap, ordträffar eller
parsning av privat thought räcker inte som användningsbevis. Privat resonemang
ska inte behöva lagras eller vara åtkomligt för detta beteende.

Observerbara handlingar kan komplettera modellrapporteringen. Markeringen är en
rapporterad användning, inte ett bevis för modellens interna tankeprocess eller
för uppgiftens sanning. Frånvaro av markering ger inte automatiskt negativ signal.
Stödjande användning skiljs från kontroll som motbevisar uppgiften. Det senare får
inte automatiskt förstärka det felaktiga tillståndet; rättelseflödet används.
En separat vägvisande uppgift kan samtidigt ha varit användbar.

Wire-format, mappning av en sammansatt projektion till flera bärare, commit-tidpunkt
och provning av modellernas markeringar återstår som teknisk design/acceptans.

## M12. Ägarskap och bevarande

En auktoritativ ägare per informationsmängd. Memory-engine äger extraherad kunskap,
semantiska samband, livscykel och referenser till ursprung. Originalkonversationer
ägs av conversation-lagring; dokument av repository/filsystem; genererade filer
av artifact-/fillagring; råa verktygsresultat av runtime-evidens/logg.
Fysisk placering och runtime-databasens kommande målbild är inte beslutade här.

Ursprung måste kunna beskrivas ärligt när råkällan är ändrad eller borta. En filväg
är inte bevis för gammalt innehåll. Versionsbundet underlag/relevant utdrag kan
behövas hos källägaren; exakt bevarandepolicy återstår. Kunskap blir inte automatiskt
falsk eller raderas för att originalet saknas.

Decay reglerar tillgänglighet; retention reglerar bevarande. Dormant kunskap raderas
inte automatiskt efter en månad. Uttryckliga raderingsbehov hanteras separat;
åtgärder får inte lämna oavsiktligt trasiga historik-, rättelse- eller källkopplingar.

## M13. Gemensam kunskapsbank: riktning och kvarvarande gräns

Långsiktig riktning är återanvändbar kunskap över projekt och konversationer utan
manuell kopiering. Identitet, relevans och åtkomst är olika ansvar. Den riktningen
auktoriserar inte att befintlig projekt-/åtkomstisolering tas bort nu. Tillfällig
uppdelning är accepterad tills beteendet och åtkomstreglerna är verifierade.
Personligt/projektlöst minne och global åtkomstmodell kräver fortsatt precisering.

## M14. Nödvändig information och representation

Varje fält inventeras för: innebörd, ursprung (kod), ägarskap, produktion (hur/när/varför),
konsumtion (kod), faktisk användning, funktionellt värde, härledbarhet, nödvändighet
och kostnad. Att kod läser värdet motiverar inte automatiskt fältet eller koden.
Skilj behov av exempelvis projekttillhörighet från lagringsplats och nyckelformat.
Identifierare optimeras för identifikation; semantisk information för förståelse.
Ingen tabellminskning får dölja förlorad information i ett odefinierat JSON-arkiv.

## Öppet före implementation

- Exakt identitetsupplösning, åtkomstmodell och gräns för gemensamt minne.
- Urvalsbudget, relevanskriterier för dormant-associationer och numeriska policies.
- Usage-wire-format, bärare i sammansatta projektioner, occurrence/commit-gräns,
  återhämtning och hur felaktiga/uteblivna modellmarkeringar hanteras.
- Källägarnas bevarande/versionering och explicita raderingsflöden.
- Fysisk representation, migration, klientkompatibilitet och återgång.

Dessa öppna frågor ändrar inte ovanstående godkända funktionella regler.
Schemaförslaget rekommenderar konkreta val men gör dem inte till antagna beslut.
