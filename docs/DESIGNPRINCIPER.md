# Designprinciper för Stadig

> Underlag för designfasen. Läs hela filen innan du tar fram visuella riktningar.
> Sammanställt från Googles och Androids designriktlinjer, forskning om hälso- och viktappar och erfarenheter från prisbelönta appar i samma område.
> Allt här är vägledning. Avvikelser går bra, men motivera dem och logga dem i `docs/BESLUT.md`.

---

## 1. Målbild

**Modern, professionell, lugn och vuxen.** Användarens omdöme om nuvarande version: fungerar bra men ser "simplistisk" ut. Målet är inte att imponera, utan att appen ska kännas lika genomarbetad som de bästa apparna i Play Butik.

Tänk "precisionsverktyg med värme": exakt och pålitlig med siffror, men aldrig kall eller dömande.

**Referensnivå** (inspiration för principer, kopiera inte utseende):

- **MacroFactor:** viktrend som huvudsak och ett "adherence-neutralt" förhållningssätt, utan skam, varningar eller röda siffror när man avviker från planen.
- **Gentler Streak** (Apple Design Award 2024, Social Impact): ett subtilt och konsekvent designspråk, data i lättillgängliga diagram och en medkännande ton.
- **Crouton** (Apple Design Award 2024, Interaction) och **Mela**: kokläge som skalar ner till det nödvändiga, alltså aktuellt steg, ingredienser och mått, i stor text.

---

## 2. Ton: neutral, aldrig dömande

Forskningen är tydlig. Hälso- och kalorappar skapar ofta skuld och skam: skam över att logga "ohälsosam" mat, irritation över påminnelser, och mer negativ stämning de dagar vågen visar upp. Bryts en "streak" minskar motivationen, särskilt när det brutna markeras tydligt. Motivationen hålls bättre uppe när det som gått bra lyfts fram och det finns möjlighet att "reparera".

**Regler:**

- **Inga värdeladdade färger på data.** Grönt eller rött för vikt upp eller ner, eller för över eller under kaloriintervallet, används aldrig. All data får neutrala datafärger. Rött är reserverat för fel och destruktiva handlingar som Släng eller Ta bort.
- **Trenden först, dagsvikten i bakgrunden.** Trendvikten är det stora talet. Dagens vägning visas mindre och dämpat.
- **Inga streak-räknare som nollställs.** Använd "5 av 7 dagar", gärna som en rad med sju punkter. Lyft fram det som blivit gjort.
- **Neutralt språk.** Inte "misslyckades", "överskred" eller "fuskdag". Säg "över intervallet", "ofullständig", "inte registrerat".
- **Inga firanden av viktnedgång** (konfetti, troféer). Stillsam bekräftelse av kontinuitet går bra, till exempel "Vikt registrerad 6 av 7 dagar".
- **Ingen motiverande kliché.** Appen ska låta som en kompetent, lugn kollega.

---

## 3. Android-förankring: Material 3 som grammatik, egen identitet ovanpå

Appen används på Android. Följ de mönster användaren redan kan, och ge dem en egen visuell identitet.

**Från Googles forskning om Material 3 Expressive** (46 studier, över 18 000 deltagare):

- Väl genomförd betoning gör att de viktigaste elementen hittas upp till fyra gånger snabbare. Betoningen skapas med färg, form, storlek, rörelse och gruppering.
- Större knappar och tydlig gruppering med hög kontrast förbättrade användbarheten för personer med olika rörlighet och syn.
- **Varningar från samma forskning:** att bryta invanda mönster sänker användbarheten. Att ta bort textetiketter från ikoner gjorde det sämre. En betydande minoritet föredrar lugnare design.
- **Slutsats för Stadig:** "Expressive light". Betona tydligt den viktigaste handlingen på varje skärm, men behåll lugnet och de välkända mönstren.

**Mönster att använda:**

- **Navigationsfält** längst ner för 3–5 likvärdiga mål. Stadig har fem: Idag, Vecka, Handla, Recept, Utveckling. Visa **ikon och etikett för alla fem**, fylld ikon och en indikator (en "pill") för den aktiva fliken, konturikoner för de inaktiva. Etiketterna ska vara korta och får aldrig radbrytas eller kortas av.
- **Bottenark** (bottom sheets) för val och snabbregistrering.
- **Snackbar** med åtgärden "Ångra".
- **En tydlig huvudhandling per skärm**, placerad där tummen når.

---

## 4. Designsystem

Bygg systemet först, som tokens/CSS-variabler, och använd det sedan överallt. Hitta aldrig på nya värden mitt i en vy.

### 4.1 Färg

- **Gråskala:** 8–10 nyanser med en svag färgton (varm eller kall), inte ren grå. Nästan allt i gränssnittet är grått: text, ytor, avdelare, fält.
- **Accentfärg:** en primär färg med 5–10 nyanser. Används sparsamt, främst för huvudhandling, aktiv flik och val.
- **Semantiska färger:** fel (röd), varning (gul/orange) och eventuellt information. Ingen "bra = grön" för data (se avsnitt 2).
- **Datafärger:** en huvudfärg för trendlinjen, en dämpad variant för enskilda mätpunkter, och ett sätt att visa *känt / uppskattat / saknas* (se 6.3).
- **Mörkt läge:**
  - Bakgrund mörkgrå med samma svaga färgton som gråskalan, inte ren svart. Material rekommenderar en nivå kring #121212.
  - Högre ytor blir ljusare i stället för att få skugga.
  - Avmätta (mindre mättade) accentfärger. Mättade färger "vibrerar" mot mörk bakgrund.
  - Brödtext inte i ren vit, utan något dämpad.
- **Kontrast:** minst 4,5:1 för text och 3:1 för ikoner och andra element som inte är text, i båda lägena.

### 4.2 Typografi

- **En typsnittsfamilj.** Antingen systemets (Roboto på Android) eller ett väl valt variabelt typsnitt som **följer med appen** (WOFF2, latinsk delmängd inklusive å, ä och ö). Inget hämtas från nätet.
- **Typskala med cirka sex steg:** display (stora nyckeltal), rubrik, underrubrik, brödtext (16 px), etikett och liten text (minst 12 px).
- **Stora nyckeltal** (trendvikt, dagens kcal) i displaystorlek med en liten, dämpad etikett. Det är det enskilt effektivaste greppet för en professionell känsla i en datadriven app.
- **Siffror med fast bredd** (`font-variant-numeric: tabular-nums`) för alla tal i listor, tabeller, grafer och nyckeltal, så att siffrorna linjerar. Proportionella siffror i löptext.
- **Hierarki** skapas med vikt och färg (dämpad grå för sekundär text), inte bara med storlek.
- **Respektera systemets textstorlek.** Använd relativa enheter och testa med förstorad text (cirka 130 %).

### 4.3 Avstånd, form och ytor

- **Avståndsskala med 4 som bas:** 4, 8, 12, 16, 24, 32, 48. Börja med för mycket luft och minska sedan.
- **Rundning:** en konsekvent skala, till exempel 8 (små element), 12 (fält), 16 (ytor och grupper), 28 (bottenark) och helt runda knappar och chips. Välj en "familj" och håll den.
- **Ytor:** gruppera med tonade ytor i stället för tunga skuggor. Undvik kort i kort och ett kort per rad. Använd hellre hela rader i listor, med avdelare eller luft.

### 4.4 Ikoner

- **En enda ikonuppsättning** som följer med appen som SVG, till exempel Material Symbols (Rounded) eller Lucide.
- **24 px, konsekvent linjetjocklek.** Konturikoner som standard och fyllda för aktivt tillstånd.
- **Ikonknappar utan text** måste ha en tillgänglig etikett (`aria-label`).

### 4.5 Rörelse och återkoppling

- **Kort och ändamålsenligt:** 150–300 ms för de flesta övergångar. Fjäderliknande easing för bottenark och tryck.
- **Tryck ger alltid synlig återkoppling**, till exempel ett tryckläge, en lätt nedskalning eller en ripple.
- **Respektera `prefers-reduced-motion`** (på Android inställningen "Ta bort animationer"). Ta då bort rörelser som inte bär information.
- Inga animationer som loopar eller pågår i flera sekunder.

---

## 5. Kännetecken för en professionell PWA

- **Rätt `theme-color` för ljust och mörkt läge**, via `<meta name="theme-color" media="(prefers-color-scheme: ...)">`, så att statusfältet smälter ihop med appen.
- **`display: standalone`**, en maskerbar ikon som fungerar i alla Android-ikonformer, och en bakgrundsfärg för startskärmen som matchar appen.
- **Respektera säkra ytor** (`env(safe-area-inset-*)`).
- **Ta bort webbkänslan:** ingen blå markering vid tryck (`-webkit-tap-highlight-color: transparent`), ingen "gummisnodd"-scroll på appskalet (`overscroll-behavior`), ingen textmarkering på knappar och flikar.
- **Inga webbsidemönster** som stora sidhuvuden, sidfötter eller länkar i löptext för navigering.
- **Laddningsindikatorer behövs nästan aldrig**, eftersom allt är lokalt. Undvik "spinners".

---

## 6. Data och grafer

### 6.1 Viktgrafen

- **Trendlinjen är huvudsaken:** tydlig och i datafärgen. Dagliga vägningar visas som små, dämpade punkter.
- **Y-axeln börjar inte på noll**, men har luft ovanför och under. Visa 3–4 stödlinjer och få etiketter.
- **Direktetikett för senaste värdet** i stället för en förklaringsruta.
- **Tryck eller dra** för att se ett värde, med en detaljruta.
- **Tidsintervall** (4 v / 3 mån / 1 år / allt) som en segmenterad kontroll.
- **Ett eventuellt mål** visas som ett diskret band, aldrig som en dominerande linje.

### 6.2 Minigrafer (sparklines)

På Idag: inga axlar och inga etiketter, bara riktningen. Användaren ska se mönstret, inte exakta värden.

### 6.3 Känt / uppskattat / saknas

Ett konsekvent visuellt språk i hela appen:

- **Känt:** fylld form och normal text.
- **Uppskattat:** ljusare eller streckad form, och ≈ före talet.
- **Saknas:** tom kontur och texten "saknas", aldrig 0.

### 6.4 Vanor

Sju punkter för veckan, fyllda eller tomma, plus "5 av 7". Ingen räknare som nollställs.

---

## 7. Vy för vy

**Idag**
- **Överst:** ett tydligt fokus. Före registrering visas huvudhandlingen "Registrera morgonen" stort och nära tummen. Efter registrering visas trendvikten som stort nyckeltal med en minigraf.
- **Därefter:** "Att göra" (bara när det finns något), dagens mat och sedan sekundär information.
- **Söndagskortet och påminnelsen om säkerhetskopia** ska vara lugna och kompakta, och inte konkurrera med huvudfokus.

**Morgonregistrering**
- Bottenark eller helskärm med ett fält per steg och mycket stor sifferinmatning med enheten bredvid.
- Huvudknappen ligger nederst, inom räckhåll för tummen.
- Snabbval 1–5 som stora, jämnt fördelade knappar.

**Vecka**
- Kompakta dagrader där dagens datum markeras.
- Måltidsplatser med tydlig skillnad mellan planerat, ätet, okänt och tomt.
- Näringsraden liten och dämpad.

**Recept**
- **Listan:** miniatyr (egen bild eller kategorisymbol) + namn + två nyckeluppgifter (tid, protein).
- **Kategorisymbolerna:** en konsekvent uppsättning, med samma form och storlek och var sin dämpad ton.
- **Detaljvyn:** bild eller symbol överst, en rad med nyckeltal (kcal, protein, tid, portioner), portionsväljare, ingredienser och sedan instruktioner.

**Kokläge**
- Bara det nödvändiga: aktuellt steg i mycket stor text, ingredienserna för steget och en tydlig förloppsindikator.
- Hög kontrast. Stora träffytor för nästa och föregående steg. Skärmen hålls tänd.

**Handla**
- Stora rader och kategorirubriker som stannar kvar överst vid scroll.
- Ett tryck bockar av: varan stryks över, dämpas och flyttas ner.
- Allt ska gå att göra med en hand.

**Utveckling**
- Graferna enligt avsnitt 6, segmenterad kontroll för tidsintervall och listan vecka för vecka.

**Söndagsflödet**
- Lugn stegindikator ("Steg 2 av 5"), en huvudknapp per steg och ingen stress.

**Inställningar**
- Grupperade standardlistor. Här behövs ingen egen formgivning, bara konsekvens.

**Tomma vyer**
- En symbol, en mening och en handling. Vänliga och korta.

---

## 8. Tillgänglighet (krav)

- **Kontrast:** text 4,5:1 och ikoner/kontroller 3:1, i både ljust och mörkt läge.
- **Träffytor:** minst 48 × 48 dp med minst 8 dp mellanrum. Ikonen kan vara 24 dp, men träffytan ska vara 48 dp.
- **Färg ensam bär aldrig information.** Komplettera alltid med form, text eller symbol.
- **Förstorad text** (cirka 130 %) får inte bryta layouten.
- **Rörelse:** respektera `prefers-reduced-motion`.
- **Etiketter** på alla ikonknappar och fält.

---

## 9. Fallgropar att undvika

- Generiska "AI-dashboards", kort i kort, ett kort per uppgift
- Många färger, gradienter överallt, glaseffekter
- Röda eller gröna värderingar av vikt och intag
- Streak-lågor, konfetti, troféer, emoji-överflöd
- Ikoner utan etiketter i navigeringen
- Okonventionell navigering som ser modern ut men är svårare att använda
- Dekor som stjäl uppmärksamhet från huvudhandlingen

---

## 10. Så tas riktningarna fram och bedöms

Ta fram **2–3 riktningar** som skiljer sig tydligt i:

- gråskalans ton (varm eller kall)
- accentfärg
- typsnitt (system eller medföljande)
- rundning och täthet

Visa varje riktning som skärmdumpar i mobilstorlek av **Idag** (efter registrering), **ett recept** och **Vecka**, i både **ljust och mörkt läge**. Lägg dem i `docs/design/`.

**Förslag på utgångspunkter** (fria att ändra):

- **A, Nordiskt lugn:** varma gråtoner, djupt grön eller blågrön accent. Akta dig för att grönt läses som "bra": använd det bara för handlingar, inte för data.
- **B, Klar precision:** kalla gråtoner, indigo eller blå accent, något stramare form.
- **C, Varm och köksnära:** varm benvit bas, dämpad terrakotta eller bärnsten som accent. Får inte förväxlas med varningsfärg.

**Bedömningskriterier för varje riktning:**

1. Känns den modern och professionell, men lugn?
2. Är den viktigaste handlingen på varje skärm tydlig?
3. Visas data utan värdering?
4. Känns den som en Android-app med egen identitet?
5. Fungerar mörkt läge lika bra som ljust?
6. Klarar den kontrastkraven?

Redovisa kort för- och nackdelar för varje riktning och rekommendera en.
