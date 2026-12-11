# Följ upp gränserna för minnets JSON-fält

Status: In Progress under A008-0233
Created: 2026-12-11
Origin: Ägarens granskning av A008-0232

## Behov

Ägaren är positiv till schemaförslagets riktning men vill följa upp att JSON-fält
inte växer till generell allt-i-allo-lagring. JSON är inte i sig ett problem;
varje fält behöver ett avgränsat ansvar och ett verifierbart kontrakt.

[Schemaförslaget](../concepts_sandbox/A008-0232_memory-schema-proposal.md) använder
JSON-fält i en SQLite-skiss. Det beslutar inte om PostgreSQL JSONB eller om ett
visst binärt lagringsformat. Uppföljningen gäller innehåll och ansvar oavsett format.
[Målbild M14](../MEMORY_TARGET.md#m14-nödvändig-information-och-representation)
kräver att representationen motiveras och att information inte göms i odefinierad JSON.

## Avgränsad uppföljning

Granska meaning_json, about_time_json, policy_json, scope_json samt eventens
before_json/after_json mot det schema som faktiskt väljs:

- Dokumentera tillåtna varianter/fält, ägare, producenter och konsumenter.
- Säkerställ validering vid skrivgränsen och en uttrycklig hantering av okända
  fält och formatändringar; ingen oavsiktlig utvidgning genom godtyckliga nycklar.
- Kontrollera att identitet, relationer, status och andra kanoniska värden inte
  får konkurrerande kopior i JSON och vanliga kolumner/tabeller.
- Bedöm om värden som filtreras, sorteras, refereras eller kräver integritetsregler
  passar bättre som kolumner/relationer. Motivera kvarvarande JSON per fält.
- Kontrollera payloadstorlek och tillväxt över tid; ingen full run-logg,
  transkriptkopia eller obegränsad historiklista i en kunskapspost.
- Prova relevanta frågor/index och formatutveckling med representativa data.
  Kräv inte normalisering enbart för att JSON används.

## När och klart-kriterium

Gör första kontrollen när detaljerat schema och skrivkontrakt tas fram, och följ
upp mot implementationens faktiska payloads efter införandet. En senare utökning
av ett JSON-kontrakt ska prövas mot samma ansvar och nödvändighetskrav.

Klart när varje JSON-fält har dokumenterat kontrakt och motivering, relevanta
validerings-/frågekontroller samt ett redovisat beslut: behåll, begränsa eller
flytta informationen till kolumner/relationer. Eventuella ändringar behöver en
separat avgränsad implementation; denna backloggpost ändrar inte schema eller kod.

## Aktivering

Ägaren godkände schemaförslaget och inkluderade denna uppföljning i A008-0233
2026-12-11. Den är inte avslutad: kandidatens kontraktstester finns, men audit,
lagringsintegration och uppföljning av faktiska payloads återstår.
