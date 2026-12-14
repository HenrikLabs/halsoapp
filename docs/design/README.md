# Designfasen

> **Designrunda 2** (struktur och hierarki) finns i [`runda2/README.md`](runda2/README.md).
> **Designrunda 3** (visuell identitet, tre riktningar att välja mellan) finns i [`runda3/README.md`](runda3/README.md).

## Resultat: riktning A med Inter

Valet blev **A – Nordiskt lugn**, med typsnittet **Inter**. Bilderna nedan är tagna från den riktiga appen med påhittad data (onsdag 9 december 2026). Beslutet och detaljerna står i `docs/BESLUT.md`.

![Efter designfasen, ljust läge](efter/oversikt-ljust.png)

![Efter designfasen, mörkt läge](efter/oversikt-morkt.png)

| Vy | Ljust | Mörkt |
|---|---|---|
| Idag | [idag-ljust](efter/idag-ljust.png) | [idag-morkt](efter/idag-morkt.png) |
| Morgonregistreringen | [registrering-ljust](efter/registrering-ljust.png) | [registrering-morkt](efter/registrering-morkt.png) |
| Vecka | [vecka-ljust](efter/vecka-ljust.png) | [vecka-morkt](efter/vecka-morkt.png) |
| Vecka, rullad till i dag | [vecka-idag-ljust](efter/vecka-idag-ljust.png) | [vecka-idag-morkt](efter/vecka-idag-morkt.png) |
| Handla | [handla-ljust](efter/handla-ljust.png) | [handla-morkt](efter/handla-morkt.png) |
| Recept | [recept-ljust](efter/recept-ljust.png) | [recept-morkt](efter/recept-morkt.png) |
| Kokläget | [koklage-ljust](efter/koklage-ljust.png) | [koklage-morkt](efter/koklage-morkt.png) |
| Utveckling | [utveckling-ljust](efter/utveckling-ljust.png) | [utveckling-morkt](efter/utveckling-morkt.png) |

**Det viktigaste som ändrats**

- Inter och Material Symbols följer med appen. Inget hämtas från nätet.
- Idag: trendvikten överst som ett kort efter morgonregistreringen, med morgonens värden längst ner.
- Vecka: markörer för äten (●), planerad (○), okänd (◌) och inget planerat (–). Knappen **+ Planera** har text och följer med i en liten rubrik när man rullar.
- Recept: en liten symbol bredvid namnet när bild saknas, så att ingredienserna syns direkt. Med bild visas bilden stort. Näringen som fyra nyckeltal.
- ”Saknar näring” i dämpad grå i stället för bärnsten.
- Rader som hör ihop ligger i tonade grupper. Data i blågrått, aldrig grönt eller rött.
- Träffytor minst 48 px, kontrast enligt avsnitt 8 (kontrolleras av ett test), förstorad text (130 %) bryter inte layouten, och all rörelse stängs av med ”minska rörelse”.
- Ny appikon och färg i statusfältet för ljust och mörkt läge.

**Skapa om bilderna:** starta `npm run dev`, kör sedan `node docs/design/skisskod/skarmdumpar.mjs docs/design/efter` och `node docs/design/skisskod/efter-oversikt.mjs docs/design/efter`. Fler vyer för kontroll kan tas med namn, t.ex. `… docs/design/efter 1 kyl,sondag,importera`, och `STADIG_TEXT=1.3` ger förstorad text.

---

## Steg 1: tre visuella riktningar

> Underlag: `docs/DESIGNPRINCIPER.md`, avsnitt 10. Skisserna nedan gjordes före valet och ändrade ingenting i appen. All data i bilderna är påhittad.

Varje riktning visas med fyra skärmar i mobilstorlek (412 × 915 punkter, som en vanlig Android-telefon), i ljust och mörkt läge:

1. **Idag** efter morgonregistreringen
2. **Ett recept** (exempelreceptet Kycklinggratäng)
3. **Vecka** högst upp
4. **Vecka**, rullad ner till dagens datum, så att markeringen av *i dag* syns

Alla tre riktningarna har samma innehåll och samma funktioner som appen har i dag. Det som skiljer är färg, typsnitt, ikoner, rundning och täthet.

Valet blev A, men med typsnittet Inter från B (se *Resultat* ovan).

---

### A – Nordiskt lugn

Varma grå toner, en djup gran-grön accent och systemets typsnitt (Roboto). Material 3-känsla: innehållet samlas i tonade grupper med rundade hörn, och den aktiva fliken får en ”pill”.

![A – Nordiskt lugn, ljust läge](a-nordiskt-lugn/oversikt-ljust.png)

![A – Nordiskt lugn, mörkt läge](a-nordiskt-lugn/oversikt-morkt.png)

| | |
|---|---|
| Gråskala | Varm, svagt grönaktig (`#F4F3EF` bakgrund, `#131513` i mörkt) |
| Accent | Gran `#1D6656` (mörkt läge: `#8DCDB8`) |
| Data | Blågrått bläck `#3D5671` – inte grönt, så att grönt aldrig betyder ”bra” |
| Typsnitt | Systemets (Roboto på de flesta Android-telefoner). Inget följer med appen. |
| Ikoner | Material Symbols Rounded |
| Rundning | 8 / 12 / 20 / 28, helt runda knappar |
| Täthet | Mellan. Rader 56 punkter. |

**Fördelar**
- Ligger närmast Android. Navigationsfält, tonade grupper och knappar fungerar som i Googles egna appar, och forskningen bakom Material 3 visar att invanda mönster är lättast att använda.
- Lugnast av de tre. Den gröna accenten finns bara på knappar och vald flik.
- Systemtypsnittet gör appen lätt och följer telefonens inställningar.
- Minst steg från dagens app, så inget känns främmande – men tydligt mer genomarbetad.

**Nackdelar**
- Systemtypsnittet ser olika ut på olika telefoner (till exempel har Samsung och OnePlus egna typsnitt). Bilderna visar Roboto.
- Grön accent i en hälsoapp kräver disciplin: data får aldrig bli grön.
- De tonade grupperna får inte bli många små kort. Högst en grupp per avsnitt.

---

### B – Klar precision

Kalla grå toner, indigo accent och typsnittet Inter som följer med appen. Platt och stram: hela rader med tunna linjer, rubriker i små versaler, mindre rundning och tätare innehåll.

![B – Klar precision, ljust läge](b-klar-precision/oversikt-ljust.png)

![B – Klar precision, mörkt läge](b-klar-precision/oversikt-morkt.png)

| | |
|---|---|
| Gråskala | Kall, svagt blå (`#FFFFFF` bakgrund, `#111318` i mörkt) |
| Accent | Indigo `#3F44B5` (mörkt läge: `#AEB2F6`) |
| Data | Stålblå `#2D6A92` |
| Typsnitt | Inter, variabelt, följer med appen (ca 50 kB) |
| Ikoner | Material Symbols Outlined |
| Rundning | 4 / 8 / 10 / 16, knappar med 10 i radie |
| Täthet | Tät. Rader 50 punkter (aldrig under 48). |

**Fördelar**
- Mest ”precisionsverktyg”. Inter har mycket tydliga siffror med fast bredd, vilket passar trendvikt, näring och mängder.
- Får plats med mest: Idag visar hela dagens mat och säkerhetskopian utan att man behöver rulla.
- Ser likadan ut på alla telefoner.

**Nackdelar**
- Kan kännas kall och lite ”kontorsprogram”. Värmen i målbilden (”precisionsverktyg med värme”) blir svagare.
- Indigo och Inter är vanliga i webbtjänster, så identiteten blir mindre egen.
- Versala rubriker och tunna linjer ger ett tätare intryck – lugnet kommer mindre från luft och mer från ordning.

---

### C – Varm och köksnära

Varm benvit bas, en dämpad terrakotta som accent och typsnittet Figtree som följer med appen. Luftigt och mjukt: större rubriker, mycket luft, få linjer, stora rundningar.

![C – Varm och köksnära, ljust läge](c-varm-och-koksnara/oversikt-ljust.png)

![C – Varm och köksnära, mörkt läge](c-varm-och-koksnara/oversikt-morkt.png)

| | |
|---|---|
| Gråskala | Varm, benvit (`#F9F5EF` bakgrund, `#171411` i mörkt) |
| Accent | Terrakotta `#9E4B2C` (mörkt läge: `#EBA889`) |
| Data | Bläckblå `#3F4D66` |
| Typsnitt | Figtree, variabelt, följer med appen (ca 20 kB) |
| Ikoner | Phosphor |
| Rundning | 12 / 16 / 24 / 28, helt runda knappar |
| Täthet | Luftig. Rader 60 punkter. |

**Fördelar**
- Mest personlig och varm. Passar recept och matlagning särskilt bra.
- Rymliga träffytor och stor text – bra vid spisen och i butiken.
- Typsnittet är vänligt men vuxet, och litet att ha med i appen.

**Nackdelar**
- Får plats med minst: på Idag hamnar middagen under kanten, och man behöver rulla oftare.
- Terrakotta ligger nära rött (fel) och orange (varning). Det kräver noggrannhet så att en knapp aldrig ser ut som en varning.
- Kan glida mot ”livsstilsapp” snarare än pålitligt verktyg.

---

### Rekommendation: A – Nordiskt lugn

A uppfyller målbilden bäst: modern och professionell, men lugn. Den bygger på mönster du redan kan från Android, vilket forskningen i `DESIGNPRINCIPER.md` säger är viktigast för användbarheten, och den får en egen identitet genom den varma gråskalan, gran-accenten och de tonade grupperna. Viktgrafen och näringen visas i en neutral blågrå datafärg, aldrig i grönt eller rött.

Om du vill att appen ska se exakt likadan ut oavsett telefon kan A få ett medföljande typsnitt (till exempel Inter från B) i stället för systemets. Det kostar ca 50 kB och ändrar inget annat.

---

### Bedömning enligt avsnitt 10

| Kriterium | A | B | C |
|---|---|---|---|
| Modern och professionell, men lugn | Ja | Ja, men sval | Ja, men mjukare än professionell |
| Tydlig huvudhandling på varje skärm | Ja | Ja | Ja |
| Data utan värdering | Ja | Ja | Ja |
| Android-känsla med egen identitet | Starkast Android | Mest egen, minst Android | Egen och varm |
| Mörkt läge lika bra som ljust | Ja | Ja | Ja |
| Klarar kontrastkraven | Ja | Ja | Ja |

### Kontrast

Uträknad enligt WCAG för färgerna i bilderna. Krav enligt avsnitt 8: text 4,5:1, grafer och ikoner 3:1. Alla par klarar kraven i båda lägena.

| Par | Krav | A ljust | A mörkt | B ljust | B mörkt | C ljust | C mörkt |
|---|---|---|---|---|---|---|---|
| Brödtext på bakgrund | 4,5 | 15,2 | 14,5 | 18,0 | 14,8 | 15,2 | 14,6 |
| Brödtext på upphöjd yta | 4,5 | 13,8 | 11,9 | 16,2 | 12,7 | 13,7 | 12,3 |
| Dämpad text på bakgrund | 4,5 | 5,8 | 7,7 | 6,3 | 7,2 | 5,9 | 7,6 |
| Dämpad text på upphöjd yta | 4,5 | 5,3 | 6,3 | 5,6 | 6,2 | 5,3 | 6,4 |
| Text på huvudknapp | 4,5 | 6,8 | 7,8 | 7,7 | 7,6 | 6,0 | 7,9 |
| Accent som text eller ikon på bakgrund | 4,5 | 6,1 | 10,0 | 7,7 | 9,2 | 5,5 | 9,1 |
| Text på accentyta (vald flik, i dag) | 4,5 | 9,6 | 9,5 | 10,9 | 10,2 | 10,8 | 9,9 |
| Trendlinje på bakgrund | 3 | 6,8 | 9,6 | 5,8 | 9,7 | 7,8 | 10,0 |
| Trendlinje på upphöjd yta | 3 | 6,1 | 7,9 | 5,2 | 8,3 | 7,0 | 8,4 |
| Mätpunkter på bakgrund | 3 | 3,4 | 4,3 | 3,5 | 3,9 | 3,4 | 4,2 |
| Mätpunkter på upphöjd yta | 3 | 3,1 | 3,5 | 3,2 | 3,3 | 3,0 | 3,5 |
| Varningstext på bakgrund | 4,5 | 5,3 | 9,1 | 5,9 | 9,2 | 5,9 | 9,1 |
| Feltext på bakgrund | 4,5 | 5,8 | 10,7 | 6,5 | 10,8 | 6,0 | 10,7 |

---

### Gemensamt för alla riktningar

Det här är förslag på hur innehållet visas. Inga funktioner ändras.

- **Idag:** efter registreringen är trendvikten det stora talet överst, med en minigraf utan axlar. Morgonens vikt och gårdagens steg står på en rad under, och ett tryck där öppnar registreringen som i dag.
- **Måltider** har en konsekvent markör: fylld punkt = äten, ring = planerad, streckad ring = okänd, streck = inget planerat. Texten står alltid bredvid, så att färgen aldrig bär informationen ensam.
- **Uppskattat** visas med ≈ före talet, även för protein i receptet.
- **”Saknar näring”** visas i dämpad grå i stället för i bärnsten, i linje med avsnitt 2 (inga värdeladdade färger på data).
- **Recept:** nyckeltalen (kcal, protein, tid, portioner) står på en rad med tydlig märkning ”Per portion · uppskattat”. **Börja laga** ligger fast längst ner, inom räckhåll för tummen.
- **Vecka:** knappen **Planera** får en text i stället för bara ett plustecken. När man rullar krymper rubriken till en smal rad överst (vanligt Android-mönster), så att veckan alltid syns.
- **Navigationsfältet** visar ikon och etikett för alla fem flikar, fylld ikon och pill för den aktiva.
- Alla träffytor är minst 48 × 48 punkter.

### Att tänka på när designsystemet byggs

- Tecknet ≈ finns inte i typsnittens latinska grunduppsättning. Om B eller C väljs ska ≈ och − tas med när typsnittet förbereds.
- Ikonerna läggs in som SVG i appen. Material Symbols och Phosphor har öppna licenser (Apache 2.0 respektive MIT), och typsnitten Inter och Figtree har SIL Open Font License.
- Kontrasten kontrolleras igen med de slutliga färgerna, och appen testas med 130 % textstorlek.

### Så togs bilderna fram

Skisserna är statiska HTML-sidor som fotograferades med webbläsaren Chromium. Koden finns i `skisskod/`:

- `riktningar.mjs` – färger, rundning och täthet för varje riktning, och kontrastkontrollen
- `generera.mjs` – bygger sidorna och tar skärmdumparna
- `oversikt.mjs` – sätter ihop översiktsbilderna

Koden behöver paketen `@fontsource/roboto`, `@fontsource-variable/inter`, `@fontsource-variable/figtree`, `@material-symbols/svg-400` och `@phosphor-icons/core` i en egen mapp (sökvägen anges med `SKISS_PAKET`). Den ingår inte i appen.
