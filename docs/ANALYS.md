# Produktanalys

> Fas 1. Kritisk genomgång av `PRODUKTBRIEF.md`. Beslut som följer av analysen finns i `BESLUT.md`, avgränsningen i `AVGRANSNING.md`.

## 1. Det som ger mest värde

Tre saker bär hela appen. Blir de riktigt bra används appen varje dag – annars inte.

1. **Morgonen på 20 sekunder.** Vikt och gårdagens steg, och sedan direkt svar på ”vad gäller i dag?”. Det är den enda dagliga vanan appen kräver. Varje extra tryck här kostar mer än en saknad funktion någon annanstans.
2. **Kedjan recept → tillagning → portioner → inköpslista.** Här sparar appen mest tid och tankearbete: en gratäng på söndag blir automatiskt fyra portioner, middagar under veckan, en påminnelse om att tina och en korrekt inköpslista.
3. **Trendvikt som tål luckor.** Ger ett lugnt, ärligt svar på ”hur går det?” utan att enskilda dagar styr humöret.

Veckorapporten och importen är **bryggan till AI-coachen**. De är inte vardagsfunktioner, men utan dem fungerar inte arbetssättet med coachen.

## 2. Motstridiga krav – och hur de löses

| Krav A | Krav B | Lösning |
|---|---|---|
| Vill inte väga eller registrera mat | Vill se näring per dag och vecka | Näringen kommer från receptens uppskattning **per portion**. Användaren väljer bara *vad* som äts, aldrig *hur mycket*. Summor visas alltid uppdelade i känt / uppskattat / saknas. |
| Registrering under 20 sekunder | Många frivilliga fält, vanor, aktivitet | Två nivåer: vikt + steg först, allt annat ett tryck bort. Vanor blir ja/nej-knappar i samma vy – ett tryck per vana. |
| Måltider ska spåras | Att bekräfta varje måltid är tungt | En fråga på morgonen: *”Följde du matplanen i går?”* **Ja** bekräftar alla planerade måltider med ett tryck. **Delvis** öppnar listan för justering. |
| Lunchen är okänd | Veckan ska summeras ärligt | Matsal får ungefärliga startvärden för lätt / normal / stor, alltid märkta *uppskattat* och ändringsbara i inställningarna. Den korta beskrivningen följer med i veckorapporten. |
| Inköpslistan härleds bara från tillagningar | Frukosten är ofta densamma och kräver också inköp | **Återkommande varor** (t.ex. havregryn, mjölk) som läggs till listan varje vecka och kan bockas bort. Kärnregeln behålls. |
| Söndagsordning i `FASER.md`: planera → inköp → rapport | Coachen ger nya recept och justeringar *som svar på* rapporten | Rapporten skickas **före** planeringen, så att coachens förslag kan importeras och planeras samma kväll. Flödet kan pausas och återupptas. |
| Avstånd till målet bara när användaren vill | Program har viktmål | Idag visar trend och takt, aldrig avstånd till målet. Målet finns en nivå ner, i Utveckling. |
| Data bara på telefonen | Data ska inte gå förlorad | Beständig lagring, säkerhetskopia i söndagsflödet och en tydlig indikator när det var länge sedan. |

## 3. Det som saknas i briefen

- **”Jag åt något annat”.** Snabbt sätt att ersätta en planerad måltid med *äts ute*, *matsal*, *standardmåltid* eller *okänt* – två tryck.
- **Kyl- och frysinventering.** Var finns portionerna nu? Möjlighet att flytta en portion till frysen, eller kasta den.
- **Hållbarhet i kylen.** Påminnelse när en kylportion har stått för länge (”Gratängen lagades för 3 dagar sedan – ät eller frys”). Billigt att bygga och förhindrar matsvinn.
- **Oplanerade rester.** En tillagning kan ge fler portioner än planen använder. De ska hamna i kylen eller frysen, inte försvinna.
- **Ångra.** Efter varje registrering eller borttagning: ”Ångra” i några sekunder. Minskar rädslan för att göra fel.
- **Återkommande varor** till inköpslistan (se ovan).
- **Påminnelser utan server.** En PWA kan inte skicka push-notiser utan en server. Påminnelser visas därför när appen öppnas – vilket passar morgonrutinen.
- **Vilken dag hör ett värde till?** Steg och vanor gäller *i går*, vikt och sömn *i natt/i morse*. Registreringen måste vara tydlig med det (se `KONCEPT.md`).

## 4. Risker

**Tekniska**

- **Dataförlust.** Rensad webbplatsdata i Chrome eller ny telefon raderar allt. Motåtgärder: `navigator.storage.persist()`, säkerhetskopia i söndagsflödet, indikator ”senaste säkerhetskopia: X dagar sedan”, förklaring i inställningarna.
- **Misslyckad migrering.** Motåtgärd: ögonblicksbild i en separat databas före varje migrering. Migreringar skrivs som rena funktioner med tester och används även när en äldre säkerhetskopia återställs.
- **Gammal version fastnar i cachen.** Motåtgärd: banner ”Ny version finns”, synligt versionsnummer i inställningarna.
- **Datum och tidszon.** Datum sparas som text (`YYYY-MM-DD`) och räknas med lokala datumfunktioner. Tester för sommartid, årsskifte och vecka 53.
- **AI-import i fel format.** AI-verktyg avviker ofta från formatet. Motåtgärd: tolerant tolkning, tydlig förhandsgranskning, aldrig tyst överskrivning.
- **Undersökväg på GitHub Pages.** `base`, `scope` och `start_url` måste stämma, annars fungerar inte offline eller installation.
- **Webbläsarfunktioner.** Tänd skärm (Wake Lock) och delning av filer (Web Share) stöds i Chrome på Android. Nedladdning som reserv om delning inte går.

**Praktiska**

- **Morgonen blir för lång** → appen överges. Antalet tryck mäts och hålls nere (se `KONCEPT.md`).
- **Söndagsflödet blir för tungt** → planeringen hoppas över. Snabbvägar: kopiera förra veckan, importera coachens meny.
- **Planen och verkligheten glider isär** → datan blir missvisande. Därför frågan ”följde du planen?” och tydlig status *planerat* kontra *genomfört*.
- **Omfånget.** Version 1 är stor. Kärnan (morgon, recept, plan, inköp, säkerhetskopia) måste bli färdig och stabil innan träning, vanor och analys byggs ut.

## 5. Förslag att stryka eller skjuta upp

- ~~**Receptbilder**~~ – infördes ändå i fas 4 på användarens begäran, kraftigt komprimerade (se `BESLUT.md`, 2026-12-08).
- **Avancerade periodjämförelser** – version 1 jämför vecka mot vecka och program mot program. Fria jämförelser senare.
- **Timer i kokläget** – trevligt men inte nödvändigt. Senare.
- **Fysiska tester** – bara en enkel lista (test, datum, resultat) i version 1.

Se `AVGRANSNING.md` för hela listan.
