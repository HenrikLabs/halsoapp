# Designprinciper för Stadig

> Underlag för designfasen. Läs hela filen innan du tar fram visuella riktningar.
> Sammanställt från Googles och Androids designriktlinjer, forskning om hälso- och viktappar och erfarenheter från prisbelönta appar i samma område.
> Allt här är vägledning. Avvikelser går bra, men motivera dem och logga dem i `docs/BESLUT.md`.
>
> **Nya funktioner:** börja med avsnitt 11. Där står byggstenarna och reglerna från designrunda 2 (december 2026). De gäller före de allmänna råden i avsnitt 4–7 när de skiljer sig åt.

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

- **Från designrunda 4: två typsnitt** som båda följer med appen: Bricolage Grotesque för rubriker och stora tal, Inter för allt annat (se 11.15).
- **En typsnittsfamilj** (före runda 4). Antingen systemets (Roboto på Android) eller ett väl valt variabelt typsnitt som **följer med appen** (WOFF2, latinsk delmängd inklusive å, ä och ö). Inget hämtas från nätet.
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
- **Listan:** miniatyr (egen bild eller kategorisymbol, 40 px) + namn + två nyckeluppgifter (≈ kcal och tid).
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
- Grupperade rader med ikon, aktuellt värde och pil. Varje mål öppnar ett eget bottenark. Säkerhetskopian är en vanlig rad, men flyttar upp överst i varningsfärg efter 7 dagar utan kopia.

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

---

## 11. Byggstenar och regler (designrunda 2, uppdaterade i runda 4)

Designrunda 4 (`docs/design/runda4/`) ändrade typskalan, la till Rutnät och Rundmätare, gav ytorna 28 px rundning och en mjuk skugga, och tog in Bricolage Grotesque. Ändringarna står i 11.10 och 11.13–11.17. Matvyerna (del 2) står i 11.18–11.20.

Varje vy byggs av samma få delar. Komponenterna ligger i `src/komponenter/Byggstenar.tsx`, stilen i `src/stil/stil.css` (avsnittet *Byggstenar*) och alla värden i `src/stil/tokens.css`. Skisser och skärmdumpar: `docs/design/runda2/` (`byggt/` visar hur det blev).

**Ordningen i en vy:** huvudbudskap → nyckeltalsrad → avsnitt med rader → *Mer* med rader med pil. Sällan använda delar (formulär, historik, förklaringar) ligger ett tryck in, i ett bottenark eller på en undersida.

### 11.1 Huvudbudskap (`Huvudbudskap`)

- Överst i vyn, i en yta (`--yta`, rundning `--r-grupp`). En kort etikett, sedan **ett stort tal** (`--t-display`) med enheten liten bredvid.
- Stort tal **bara där det finns ett verkligt nyckeltal**: trendvikt (Idag, Vikt, söndagen), takt (Insikter), steg per dag (Aktivitet), senaste midjemåttet (Mått). Annars en rubrik i stället för talet (”Första takten om cirka 5 dagar”, ”Inga mått än”).
- Inget stort tal i Vecka (veckoremsan är huvudbudskapet), Handla (en tunn rad med mätare: ”16 av 17 kvar ▬ 1 i korgen”), Vanor och Inställningar.
- Under talet: 1–2 **statusrader** (`Status`, `Statusrad`): text med ikon, inte chips. Förändring i datafärg (`ton="data"`), sekundärt dämpat (`ton="svag"`). Sedan vid behov en tidsväljare och en graf i samma yta.

### 11.2 Nyckeltalsrad (`Nyckeltal`)

- 2–4 celler i en yta med tunna avdelare: tal i halvfet med liten enhet, etikett under i `--t-liten`.
- Okänt värde visas som ”–”, aldrig 0. Uppskattat får ≈ före talet.
- `centrerad` för receptets rad (kcal, protein, tid, portioner), `rutnat` för två rader.

### 11.3 Mätare (`Matare`, `Matarblock`, `MatarForklaring`)

- Vågrät stapel för ”så här långt mot målet”: fylld del = känt, randig del = planerat, ram = målintervall, streck = ett målvärde.
- `Matarblock` har en rad text ovanför: värdet till vänster, målet till höger.
- Mätaren värderar aldrig: samma datafärg över, under och inom målet.
- Används för mat i dag mot målet, steg i går mot stegmålet, planerade måltider, det som samlas in till insikterna och Handlas rad.

### 11.4 Avsnitt (`Avsnitt`)

- Rubrik i `--t-avsnitt` (16 px, halvfet) med ett antal i dämpad text efter (”Att göra 2”), och vid behov en textknapp till höger (”+ Pass”, ”Vecka”).
- Innehållet i en yta. Korta listor i en yta står utan avdelare.
- Långa listor med rubriker som ska synas vid rullning använder `klisterrubrik` (receptets Ingredienser och Gör så här, Handlas kategorier).

### 11.5 Rad med pil (`Radlank`) och ikonruta (`Ikonruta`)

- En rad är minst 56 px hög: ikonruta 40 × 40 (valfri), titel, en rad dämpad text under (högst två rader), värde till höger och en pil.
- Pil åt höger = öppnar något (undersida eller bottenark). Pil ner/upp = fäller ut på plats. Ingen pil = gör något direkt.
- Ikonrutan är neutral (`--yta-hog`). `handling` ger den en accentnyans, för rader som är en handling (påminnelser, + Lägg till-arkets val).
- Allt som är ”mer om detta” blir rader med pil under ett avsnitt *Mer*, inte knappar.

### 11.6 Bottenark (`Blad`)

- Val och formulär öppnas nerifrån: + Lägg till, receptets meny ⋮, ett mål, ett nytt mått, en vanas fyra veckor.
- Rubrik och stäng-kryss överst. Valen är rader med ikonruta. Huvudknappen (Spara) ligger sist i `blad-fot`, i full bredd.
- Ett ark i taget: ett val i ett ark ersätter arket med nästa.

### 11.7 Pillerform bara för det som går att trycka på (`Pill`)

- Pillerform (helt rund) används bara för knappar, segment, filter och genvägar (”Kyl och frys 3”, ”Veckorapport”).
- Status och fakta visas som text med ikon (`Status`), aldrig som piller eller chips.

### 11.8 Knapphierarki

- **Huvudknapp:** fylld (`knapp-primar`). **Högst en per vy**, för vyns viktigaste handling: Registrera morgonen, Börja laga, + Planera, Nästa, Spara.
- **Sekundär:** tonad (`knapp-tonal`, och grundknappen `knapp` ser likadan ut): + Lägg till, Planera, Tillbaka, Lägg till vara.
- **Tertiär:** text (`knapp-text`, `Lank`): Inte nu, Därför, + Test. Alla textknappar ser likadana ut, utan understrykning.
- Ingen konturknapp. Fara (Ta bort, Ersätt min data) har egen ton (`knapp-fara`) och bekräftas alltid i ett andra steg.
- Ikonknappar (`ikonknapp`) har 48 dp träffyta och en `aria-label`.
- En knapp som alltid ska nås utan att rulla ligger i sidhuvudet eller som flytande knapp nere till höger (`flytknapp`, Handla). Den lyfts över Ångra-raden.

### 11.9 Ytor

- Tre nivåer: `--bakgrund` (sidan), `--yta` (kort och grupper), `--yta-hog` (inne i en yta: ikonrutor, spår i mätare, segment). `--yta-hogst` för det mörkaste spåret.
- Inget kort i kort. En yta per grupp, inte en per rad.
- Förslag (Insikter, söndagen, Aktivitet) är neutrala ytor med en ikon och en rubrik. Accentfärgen finns bara på knappen.
- **Ett förslag i taget.** Finns flera förslag visas det första, med en rad om att fler väntar. Nästa visas när det första är besvarat. Då har vyn aldrig mer än en fylld knapp för förslag.
- Varning (`--varning-yta`) bara för det som verkligen kräver uppmärksamhet, till exempel säkerhetskopian efter 7 dagar.

### 11.10 Textstorlekar (designrunda 4)

Sju steg, inga andra storlekar. Alla i rem, så att större systemtext (130 %) följs.

| Token | Storlek | Typsnitt | Används till |
|---|---|---|---|
| `--t-jatte` | 80 px | Bricolage extrafet | huvudbudskapets tal: trendvikt (Vikt, söndagen), takt (Insikter), steg per dag (Aktivitet), midjemått (Mått) |
| `--t-tal` | 36 px | Bricolage fet | tal i rutor, fältens tal |
| `--t-sidrubrik` | 32 px | Bricolage extrafet | sidans rubrik |
| `--t-avsnitt` | 20 px | Bricolage fet | avsnitt, bladrubriker, dagrubriker, kcal och protein i Energi-rutan |
| `--t-brod` | 16 px | Inter | brödtext, radtitlar |
| `--t-etikett` | 14 px | Inter | sekundär text, status, rutornas etiketter |
| `--t-liten` | 13 px | Inter | fotnoter, etiketter under tal. Ingen text är mindre. |

**Undantag:** trendvikten på Idag är **60 px** (`--t-jatte-idag`), så att rutnätet syns utan att rulla. 80 px gäller på Vikt och för takten i Insikter.

Hierarki skapas med vikt (400, 500, 600, 700, 800) och dämpad färg, inte fler storlekar. Alla tal har `tabular-nums`. De gamla namnen `--t-display`, `--t-rubrik` och `--t-underrubrik` finns kvar som alias.

### 11.11 Rörelse

- `--rorelse-kort` (150 ms) för tryck och färgbyten, `--rorelse` (220 ms) för in- och utfällning, `--rorelse-ark` (320 ms) för bottenark. `--easing` som standard, `--easing-fjader` för tryck och ark.
- Rörelse bär information: en avbockad vara visar bocken och glider sedan ner till I korgen (450 ms) med Ångra, en dag i Vecka blinkar till när veckoremsan hoppar dit, det lilla toppfältet glider in när rubriken rullats bort.
- Med `prefers-reduced-motion` blir alla tider 0 och animationerna tas bort.

### 11.12 Övriga regler

- **48 dp** träffyta för allt som går att trycka på, även små plus och kryssrutor.
- **Grafer:** trenden i datafärg, vägningar som dämpade punkter, mål som streck eller band, den aktuella veckan mörkare i stapeldiagram. En förklaring under grafen när mer än en form används.
- **Ja, nej och inte registrerat** har olika form (fylld, ring, streckad ring), inte bara färg.
- **Mörkt läge och nästan ingen data** kontrolleras för varje ny vy. Tomt läge: en rubrik som säger när något kommer, eller en mening och en handling.
- **Nya sammanfattningar** (tal som räknas fram för en byggsten) skrivs som rena funktioner med tester.

### 11.13 Rutnät och rutor (`Rutnat`, `Ruta`, `Rutatal`)

- **Rutnät:** `repeat(auto-fit, minmax(10.5rem, 1fr))`. Två rutor i bredd på en telefon; med 130 % text blir det en kolumn av sig självt. `bred` ger en ruta hela bredden.
- **Ruta:** `--yta`, rundning 28 px, `--skugga`. Överst en etikett med **fylld ikon** och kort rubrik (”Energi”, ”Steg i går”), sedan talet (`--t-tal`, 36 px) med liten enhet, och en etikett under. Hela etiketten kan vara en länk med pil.
- **Nyckeltal som rutor:** `Nyckeltal` med `ikon` och `rubrik` på cellerna ger rutor i stället för en rad. Utan rubrik blir det små rutor, tre i bredd (Vecka: kcal, protein, pass).
- Används på Idag (Energi, Steg i går, Nästa måltid, Pass i dag), Vecka, Insikter (Förbränning, Följsamhet, Prognos), Vikt (7-dagarsmedel, I morse, Målvikt) och Aktivitet (Pass, Tid, Simning).
- Saknat värde visas som ”–” med en etikett som säger varför (”saknas”, ”inget ätet”, ”samlas in”), aldrig 0.

### 11.14 Rundmätare (`Rundmatare`)

- Samma regler som den vågräta mätaren: **fylld båge = ätet, randig båge = planerat, två streck = målintervall**, spåret i `--spar`. Bågen är 270 grader med öppningen nedåt.
- Talet står i mitten (20 px Bricolage fet) med ≈ när det är uppskattat. Geometrin räknas i `src/lib/rundmatare.ts` (ren funktion med tester).
- Bara i Energi-rutan på Idag. Proteinet står under med lika stort tal och en tunn vågrät mätare.

### 11.15 Typsnitt, rundning och skuggor

- **Bricolage Grotesque** (variabelt, OFL 1.1, `src/stil/typsnitt/`) för sidrubrik, avsnitt och stora tal. **Inter** för allt annat. Båda följer med appen som WOFF2 och precachas av service workern.
- **Rundning:** 28 px på kort, rutor och ark (`--r-ruta`), 20 px på bilder och fält (`--r-bild`, `--r-falt`), 18 px på val (`--r-val`), 14 px på ikonrutor, helt runt på knappar och piller.
- **Skugga:** en mjuk skugga (`--skugga`) på kort och rutor i ljust läge. I mörkt läge ingen skugga; ytan skiljs från bakgrunden med ljusare ton.
- **Fält** är 64 px höga med talet i Bricolage 36 px och enheten liten bredvid. Valt svar får accentnyans och ram.

### 11.16 Tal som glider och vibration

- **Tal som glider** (`GlidandeTal`): när ett tal ändras glider bara de siffror som ändrats in (240 ms, `--rorelse-tal`). Aldrig när vyn öppnas. Används i Energi-rutan, Steg-rutan och Handlas mätare.
- **Vibration** (`vibrera()`): en kort puls (10 ms) vid avbockning (Handla, Att göra, Klar) och när morgonen sparas. Inget annat vibrerar.
- Med *Ta bort animationer* (`prefers-reduced-motion`) glider inga tal, `--rorelse-tal` är 0 och inget vibrerar.

### 11.17 Tangentbordet

- `interactive-widget=resizes-content` i `<meta name="viewport">`: Chrome på Android krymper sidan när tangentbordet öppnas, så att bottenarkets fot (Spara) följer med upp.
- **Nedre menyn och flytknappar göms medan tangentbordet är uppe** (`data-tangentbord="oppet"` på `<html>`, `src/app/tangentbord.ts`). Regeln: ett fält som öppnar tangentbordet har fokus och den synliga höjden har krympt minst 150 px (`src/lib/tangentbord.ts`, ren funktion med tester).
- Kontrolleras med `docs/design/runda4/skisskod/kontroll.mjs`.

### 11.18 Receptbilder och illustrationer (`Receptbild`, `Illustration`)

- **Ett recept utan foto visar alltid kategorins illustration** på kategorins bakgrund (sand, salvia eller aprikos), aldrig en tom ruta eller en ikon. Det gäller i listan, på favoritkorten, i kategoricirklarna, i filterarket, på receptet, i kokläget och på Laga-raden i Vecka.
- Illustrationerna har tre toner (`--ill-1` till `--ill-3`) och linjer i `--ill-linje`, 2,4 i tjocklek på 64 × 64. En ny kategori får en ny illustration i samma stil (som Gratäng).
- **Format:** 4:3 i listor och kort. På receptet är fotot 4:3 i full bredd, och utan foto är sidhuvudet 8:3.
- **Mörkt läge:** foton får en lätt dämpning (`--bild-filter`, `brightness(0.94)`), illustrationerna ingen. Startvärdet justeras efter test med riktiga foton.
- Bara egna foton. Utan egna foton används illustrationerna, även i skisser och skärmdumpar.

### 11.19 Receptbläddringen och filterarket

- **Genvägar** är en rad med fyra chips som delar bredden, och de slår bara på befintliga filter. En vald genväg har accentnyans, kant i accentfärg och fetare text, men ingen bock, så att raden inte blir bredare. Med stor text radbryts raden.
- **Valda filter** visas alltid som chips med × (48 dp träffyta) och **Rensa**, i samma ordning som i filterarket.
- **Kategorier** är cirklar (64 px) i fyra kolumner på ett varmt kort. Bara kategorier som har recept visas. Namnen radbryts med stor text, och kolumnerna blir aldrig färre.
- **Receptfakta** skrivs alltid `≈ kcal · ≈ protein · tid` (+ `· ★ betyg` i raderna). Ett saknat värde blir `– kcal`, och en del bryts aldrig på mitten.
- **Filterarket:** grupper med chips som radbryts. Mindre använda filter ligger i det hopfällda **Mer**, som visar hur många val som är gjorda där inne. Taggarna har ett eget ark, och bara ett ark är öppet åt gången. Den enda fyllda knappen är **Visa N recept**.

### 11.20 Receptet och kokläget

- **Knappar på bild** ligger i runda plattor (`--pa-bild-yta`) med 48 dp träffyta.
- **Under namnet** står bara det man väljer recept efter: källa, betyg, Frysvänlig och tid. Resten ligger i **Bra att veta**.
- **Fast knapprad** längst ner (Planera tonad, Börja laga fylld) över menyn. Sidan har plats under sista innehållet, så att raden aldrig täcker något.
- **Kokläget:** en liten bild och namnet överst, steget i stor text och stegets ingredienser i ett varmt kort. **Nästa** är den enda fyllda knappen.
- Kontrolleras med `docs/design/runda4/skisskod/kontroll-mat.mjs`: inget svep i sidled, 48 dp träffytor, högst en fylld knapp, att knappraden inte täcker något, ”–” för saknade värden och *Ta bort animationer*. Kontrollerna körs med normal och 130 % text.
