# Beslutslogg

> Viktiga beslut med datum och motivering. Nyast längst ner. Beslut märkta **preliminärt** väntar på användarens svar.

*Status 2026-12-07: alla beslut från fas 1 är godkända.*

### 2026-12-07 – PWA behålls

**Beslut:** Appen byggs som PWA enligt briefen.
**Varför:** En enda enhet (Android + Chrome) som stöder installation, offline, tänd skärm (Wake Lock) och delning av filer (Web Share). Ingen appbutik, uppdateringar via GitHub Pages. Det enda som kräver en riktig Android-app är automatisk stegsynk via Health Connect – det väntar till efter version 1 och kan lösas med Capacitor ovanpå samma kod.

### 2026-12-07 – Teknikvalen i `CLAUDE.md` bekräftas

**Beslut:** Vite, React, TypeScript (strict), Dexie, vite-plugin-pwa, Vitest, egna SVG-diagram.
**Varför:** Beprövat, litet och fungerar helt offline. Inget skäl att avvika.

### 2026-12-07 – Fältnamn utan å, ä och ö

**Beslut:** Alla namn i kod, databas och importformat skrivs i camelCase utan å, ä och ö (`naringPerPortion`). Text som visas är på svenska.
**Varför:** AI-verktyg och tangentbord hanterar å, ä och ö i nycklar olika. ASCII-nycklar ger färre importfel.

### 2026-12-07 – Tekniskt namn `halsoapp`

**Beslut:** Importformat, säkerhetskopior och databas använder namnet `halsoapp`, oberoende av appens visningsnamn.
**Varför:** Visningsnamnet kan ändras utan att gamla filer slutar fungera.

### 2026-12-07 – Navigation med fem flikar

**Beslut:** Idag, Vecka, Handla, Recept, Utveckling. Inställningar via kugghjul. Träning och vanor har ingen egen flik.
**Varför:** Flikarna motsvarar frågorna i briefen och de fyra situationerna. Träning och vanor registreras där de hör hemma i vardagen och följs upp i Utveckling (se `KONCEPT.md`).

### 2026-12-07 – Påminnelser bara i appen

**Beslut:** Påminnelser (tina, laga, ät eller frys) visas i Idag-vyn. Inga push-notiser i version 1.
**Varför:** Push från en PWA kräver en server, vilket bryter mot principen om inga externa tjänster. Morgonrutinen gör att påminnelserna ändå syns i tid.

### 2026-12-07 – Morgonregistrering i två delar

**Beslut:** *I morse* (vikt, sömn) sparas på dagens datum. *I går* (steg, följsamhet, vanor, energi, hunger, mättnad, kommentar) sparas på gårdagens datum.
**Varför:** Steg och vanor är kända först i efterhand. Tydliga datum förhindrar att värden hamnar på fel dag.

### 2026-12-07 – Måltider bekräftas med en fråga

**Beslut:** ”Följde du matplanen i går?” – **Ja** bekräftar alla gårdagens planerade måltider. Obekräftade måltider förblir *planerade*, aldrig ”inte ätna”.
**Varför:** Att bekräfta varje måltid är för tungt. Utan bekräftelse blir näringsdatan missvisande.

### 2026-12-07 – Indelning av näring

**Beslut:** *Känt* = recept eller standardmåltid med näringsvärden. *Uppskattat* = matsal (med värden från inställningarna) eller äts ute med angivna kcal. *Saknas* = okänt innehåll eller näring saknas. Obekräftade måltider visas separat som *planerat*.
**Varför:** All näring är uppskattningar, men det är skillnad på ”vi vet vad du åt” och ”en grov gissning”. Ett ofullständigt intag ska aldrig se komplett ut.

### 2026-12-07 – Portioner som egna poster

**Beslut:** Varje portion från en tillagning är en egen post med plats (kyl/frys) och status.
**Varför:** Gör frysinventering, tinpåminnelser, rester och kassering enkla och tydliga.

### 2026-12-07 – Tillagningen sparar en kopia av receptets näring

**Beslut:** Tillagningen kopierar receptets namn och näring. Kopian låses när tillagningen markeras som lagad.
**Varför:** Historiska veckor ska inte ändras om ett recept redigeras eller arkiveras.

### 2026-12-07 – Återkommande varor

**Beslut:** Frukostvaror och liknande hanteras som *återkommande varor* på inköpslistan, inte som ingredienser i standardmåltider.
**Varför:** Kärnregeln (inköp härleds från tillagningar) behålls, och det blir enklare än att räkna ingredienser per frukost.

### 2026-12-07 – Migreringar som rena funktioner

**Beslut:** Varje migrering är en ren funktion som används både vid databasuppgradering och vid återställning av äldre säkerhetskopior. Ögonblicksbild sparas i en separat databas före migrering.
**Varför:** Samma kod testas en gång och fungerar på båda ställena. En separat databas överlever en misslyckad uppgradering.

### 2026-12-07 – Trendvikt

**Beslut:** Tidsviktat exponentiellt medelvärde med faktor 0,9 per dag.
**Varför:** Utjämnar dagsvariationer, tål luckor utan att hitta på värden och reagerar på en vecka eller två.

### 2026-12-07 – Söndagsflödets ordning

**Beslut:** Veckan som gått → rapport till coachen → planera nästa vecka → inköpslista → säkerhetskopia. `FASER.md` (fas 6) är uppdaterad. Godkänt av användaren.
**Varför:** Coachens svar på rapporten (nya recept, veckomeny) kan då importeras och planeras samma kväll.

### 2026-12-07 – Matsalslunch med egna ungefärliga värden

**Beslut:** Matsalslunch har startvärden som alltid är märkta *uppskattat* och kan ändras i inställningarna:

| Storlek | kcal | Protein |
|---|---|---|
| Lätt | 500 | 30 g |
| Normal | 700 | 40 g |
| Stor | 900 | 50 g |

Ett tomt värde i inställningarna betyder *saknas*. Värdena kopieras till måltiden, så att en senare ändring i inställningarna inte skriver om gamla veckor. Den korta beskrivningen (t.ex. ”kycklinggryta med ris”) följer med i veckorapporten. Godkänt av användaren.
**Varför:** Ger en användbar veckosummering utan att väga något. Märkningen *uppskattat* gör att det aldrig ser ut som känd näring. Beskrivningen ger coachen ett sammanhang. (Ersätter förslaget att matsal skulle räknas som saknad.)

### 2026-12-07 – Receptbilder skjuts upp

**Beslut:** Inga receptbilder i version 1. Godkänt av användaren.
**Varför:** Tar mycket lagringsutrymme, gör säkerhetskopior tunga och ger lite värde i vardagen.

### 2026-12-07 – Namn: Stadig

**Beslut:** Appen heter **Stadig**. Tekniskt namn i kod och filer är fortfarande `halsoapp`. Godkänt av användaren.
**Varför:** Fungerar för viktnedgång, viktstabilitet och träning. Lugnt och vuxet.
