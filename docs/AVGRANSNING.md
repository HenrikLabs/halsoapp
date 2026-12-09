# Avgränsning – version 1

> Vad som ingår i version 1 (fas 2–8 i `FASER.md`) och vad som väntar. Motiveringar finns i `ANALYS.md` och `BESLUT.md`.

## Ingår i version 1

**Grund**
- PWA som fungerar helt offline, installeras från Chrome på Android.
- Lokal databas med versioner och migreringar, ögonblicksbild före migrering.
- Fullständig säkerhetskopia (dela eller ladda ner) och återställning med förhandsgranskning.
- Begäran om beständig lagring och status i inställningarna.
- Banner ”Ny version finns”.

**Idag och registrering**
- Idag-vyn med påminnelser, dagens mat och aktivitet, kort trend.
- Morgonregistrering: vikt, gårdagens steg. Ett tryck bort: sömn, energi, hunger, mättnad, följsamhet, vanor, kommentar.
- Kroppsmått.
- Trendvikt, 7-dagarsmedel, veckomedel, viktgraf.
- Import av dagslogg i radformat.

**Recept**
- Bibliotek med sök, taggar, filter, favoriter, betyg.
- Skapa, redigera, duplicera, arkivera.
- Portionsskalning, kokläge med tänd skärm.
- Import genom att klistra in text eller välja fil, med rimlighetskontroll av näring.
- 2–3 exempelrecept, märkta, kan tas bort med en åtgärd.
- Receptbilder från telefonens galleri, kraftigt komprimerade och sparade lokalt, en i taget eller många på en gång matchade via filnamnet. Följer med i säkerhetskopian. Symbol per kategori för recept utan bild.

**Plan och inköp**
- Tillagningar med portioner i kyl och frys, inventering, flytta och kasta portioner.
- Måltider: portion, standardmåltid, matsal, äts ute, okänt.
- Kopiera vecka, flytta och byta måltider, importera veckomeny.
- Påminnelser: tina, laga, kylportion som stått länge.
- Näring per dag och vecka: känt / uppskattat / saknas.
- Inköpslista: enhetsregler, basvaror, återkommande varor, egna varor, kategorier i butikens ordning, avbockning offline.

**Söndag och rapport**
- Söndagsflödet i fem steg, kan pausas.
- Veckorapport i Markdown, kopiera eller dela. Mål för energi och protein överst, jämförda med dagar som har komplett näring.
- Export av historik som CSV och receptbibliotek som JSON.

**Träning och vanor**
- Stegmål, planerade och genomförda pass, enkla träningsprogram.
- Progressionsförslag som kräver godkännande.
- Enkla fysiska tester (test, datum, resultat).
- 3–5 aktiva vanor, visade som ”X av 7 dagar”.
- Program och tidsbegränsade utmaningar.

## Väntar till senare

| Funktion | Varför den väntar |
|---|---|
| Automatisk stegsynk (Health Connect) | Kräver Android-app (t.ex. Capacitor). |
| Push-notiser | Kräver server. Påminnelser visas i appen. |
| Timer i kokläget | Bra men inte nödvändigt. |
| Förpackningsstorlekar och matsvinn | Enligt briefen. |
| Egen livsmedelstabell (näring från ingredienser) | Stort arbete, uppskattningar räcker i dag. |
| Fria periodjämförelser | Vecka mot vecka och program mot program räcker i version 1. |
| Direkt AI-integration | Enligt briefen. Coachen nås via rapport och import. |
| Synonymer för ingredienser (”vetemjöl” = ”mjöl”) | Version 1 slår ihop på exakt namn. AI-instruktionen ber om enhetliga namn. |
| Flera användare eller enheter | Appen är personlig och används på en telefon. |
