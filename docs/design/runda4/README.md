# Designrunda 4: ett samlat koncept

> **Bara skisser. Inget i appen är ändrat.** Strukturen från runda 2 ligger fast: samma vyer, ordning, byggstenar och funktioner. Bara utseendet är nytt.
> All data i bilderna är påhittad. Mappen `bilder/` fanns inte, så matbilderna är **ritade platshållare** för egna foton (samma som i runda 3). Inga bilder är hämtade från nätet.
>
> **Allt i en fil:** [`designrunda-4.pdf`](designrunda-4.pdf) har hela texten och alla bilder, ljust och mörkt sida vid sida.

## Innehåll

1. [Konceptet: två lägen, en identitet](#1-konceptet-två-lägen-en-identitet)
2. [Den gemensamma grunden](#2-den-gemensamma-grunden)
3. [Data och vardag](#3-data-och-vardag)
4. [Mat](#4-mat)
5. [Ett verkligt val: kategorirutnätets form](#5-ett-verkligt-val-kategorirutnätets-form)
6. [Förstorad text (130 %)](#6-förstorad-text-130-)
7. [Kontrast](#7-kontrast)
8. [Granskning](#8-granskning)
9. [Öppna frågor](#9-öppna-frågor)
10. [Skapa om bilderna](#10-skapa-om-bilderna)
11. [Byggt: del 1 (version 0.10.0)](#11-byggt-del-1-version-0100)

---

## 1. Konceptet: två lägen, en identitet

| | Data och vardag | Mat |
|---|---|---|
| **Vyer** | Idag, morgonregistreringen, Vecka, Handla, Insikter, Vikt (och resten av Utveckling) | Receptbläddringen, ett recept, kokläget |
| **Anda** | B från runda 3: exakt, stora tal, rutor | C från runda 3: bilder i fokus, varmt och levande |
| **Bär känslan** | Stora tal i Bricolage, rundmätare och mätare | Foton och illustrationer i 4:3 |
| **Kort** | Neutral vit yta | Något varmare yta (gräddvit) |
| **Gemensamt** | Bakgrund, typsnitt, accentfärg (gran), datafärg, rundning 28 px, ikoner, meny, knappar, rörelse | |

**Vad som ändrats sedan runda 3**, enligt din utvärdering:

- Den svarta rutan *Pass i dag* är borta. Alla fyra rutorna på Idag har samma neutrala yta, och *Klar* är en sekundär knapp.
- Insikter har inga mörka eller tonade kort. Förslaget är en neutral ruta med en ikon, och accentfärgen finns bara på knappen *Uppfattat*.
- Fraunces är borta. Bricolage Grotesque används för rubriker och stora tal i hela appen, även för receptnamnet.
- Inga miniatyrer vid måltiderna i Vecka. Bara *Laga*-raden har en bild.
- Inga filterknappar som måste svepas. Allt ligger i ett bottenark bakom knappen **Filter**. Kategorierna syns som ett rutnät utan att svepa.
- Stor första bokstav på alla filter och taggar: *Favoriter*, *Mest protein*, *Vardag, Gratäng, Meal prep*.

---

## 2. Den gemensamma grunden

| Ljust | Mörkt |
|---|---|
| ![Grunden ljust](skisser/grund-ljust.png) | ![Grunden mörkt](skisser/grund-morkt.png) |

**Typsnitt.** Bricolage Grotesque (SIL OFL 1.1, cirka 75 kB som WOFF2) för sidrubriker, avsnittsrubriker och alla tal i rutor och nyckeltal. Inter för allt annat. Båda följer med appen.

| Storlek | Typsnitt | Används till |
|---|---|---|
| 80 px | Bricolage, fet | Jättetalet: trendvikt (Idag, Vikt) och takt (Insikter) |
| 36 px | Bricolage, fet | Tal i rutor (8 280, 92 %) och siffrorna i morgonregistreringens fält |
| 32 px | Bricolage, extrafet | Sidrubrik och receptnamn. Inter 32 px för steget i kokläget |
| 20 px | Bricolage, fet | Avsnittsrubrik, bladrubrik, namn i rutor (Lunch, Kroppsvikt A) och nyckeltal |
| 16 px | Inter | Brödtext, radtitlar, receptnamn i listor |
| 14 px | Inter | Etiketter och sekundär text |
| 13 px | Inter | Fotnoter. Ingen text är mindre. |

**Färg.** En neutral gråskala, en accentfärg (gran) bara för handlingar och val, och data i blågrått. Ingen röd eller grön värdering. Inga svarta, mörka, bläckblå eller helt tonade kort. Matläget lägger bara till en varmare kortyta och illustrationernas toner (se avsnitt 4). Alla färger står i `skisskod/palett.mjs`.

**Form.** Rundning 28 px på rutor och kort, 20 px på bilder, helt runda knappar och chips. Mjuka skuggor i ljust läge, inga skuggor i mörkt läge (ljusare ytor i stället). Fyllda ikoner för det som är aktivt och i rutornas etiketter, kontur för det som är inaktivt.

**Rörelse, tryck och vibration** enligt runda 3 avsnitt 6: tal som glider (bara siffrorna som ändras, 240 ms), tryckläge och 97 % nedskalning, kort vibration vid avbockning och sparande. Allt följer *Ta bort animationer*.

**Bilder.** Samma format överallt: 4:3, beskuren mot mitten. Ett recept utan foto visar kategorins illustration mitt på en av tre dämpade bakgrunder. I mörkt läge dämpas foton och illustrationer något (ljusstyrka 86 %, mättnad 90 %).

---

## 3. Data och vardag

### 3.1 Idag, efter registrering

| Ljust | Mörkt |
|---|---|
| ![Idag ljust](skisser/idag-ljust.png) | ![Idag mörkt](skisser/idag-morkt.png) |

- **Trendvikten** stort överst (80 px), med förändringen som status, minigrafen och morgonens värden i foten.
- **Rutnätet** med fyra rutor i samma neutrala yta: *Energi* (rundmätare, och protein som tunn mätare under), *Steg i går* (mätare mot stegmålet och snitt 7 dagar), *Nästa måltid* och *Pass i dag* med sekundärknappen **Klar**. Plus-knappen i *Pass i dag* är genvägen *+ Pass*.
- Rutnätet ersätter mätarna i *Mat i dag* och hela avsnittet *Aktivitet*, så inget visas två gånger. *Mat i dag* är nu bara måltiderna, förklaringen och **Lägg till**.
- Ingen fylld knapp: vyns viktigaste handling är redan gjord.

### 3.2 Idag, före registrering

| Ljust | Mörkt |
|---|---|
| ![Idag före ljust](skisser/idag-fore-ljust.png) | ![Idag före mörkt](skisser/idag-fore-morkt.png) |

- Den breda rutan överst blir **God morgon** med det som saknas som status och vyns enda fyllda knapp, **Registrera morgonen**, i full bredd.
- Inget stort tal förrän vikten finns. Gårdagens trendvikt står som en dämpad rad.
- Rutorna visar det planerade och ”–” där inget finns: Energi ”inget ätet”, Steg i går ”saknas”. Aldrig 0.

### 3.3 Morgonregistreringen

| Ljust | Mörkt |
|---|---|
| ![Registrering ljust](skisser/registrering-ljust.png) | ![Registrering mörkt](skisser/registrering-morkt.png) |

- Samma bottenark och ordning som i dag. Talen i fälten är stora, i Bricolage, med enheten liten bredvid.
- Fälten och snabbvalen har större rundning (20 respektive 18 px). Valt svar har accentnyans och ram, så att valet syns utan färg.
- **Spara** är den enda fyllda knappen, längst ner.

### 3.4 Vecka

| Ljust | Mörkt |
|---|---|
| ![Vecka ljust](skisser/vecka-ljust.png) | ![Vecka mörkt](skisser/vecka-morkt.png) |

- Veckoremsan som B, men **I dag** har ram och text i gran i stället för en helt fylld kolumn.
- Tre små rutor: kcal per dag, protein per dag och pass klara.
- **Inga miniatyrer vid måltiderna.** Bara *Laga*-raden har en bild (fotot, eller kategorins illustration om fotot saknas).
- **+ Planera** är vyns fyllda knapp.

### 3.5 Handla

| Ljust | Mörkt |
|---|---|
| ![Handla ljust](skisser/handla-ljust.png) | ![Handla mörkt](skisser/handla-morkt.png) |

- Samma lista som i dag: kategorirubriker i Bricolage, stora rader, kryssrutor med 48 dp träffyta.
- Mätaren *18 av 19 kvar* ligger i en egen tunn ruta.
- **Lägg till vara** är en flytande sekundär knapp. Ingen fylld knapp.

### 3.6 Insikter

| Ljust | Mörkt |
|---|---|
| ![Insikter ljust](skisser/insikter-ljust.png) | ![Insikter mörkt](skisser/insikter-morkt.png) |

- B:s form: **takten** stort med grafen i en neutral ruta i full bredd. Därunder rutorna *Förbränning*, *Följsamhet* och *Prognos*.
- Grafen och staplarna i datafärgen och dess dämpade variant. Inga andra färger.
- **Förslaget** är en neutral ruta med ikonruta, mätare och text. **Uppfattat** är vyns enda fyllda knapp.

### 3.7 Vikt

| Ljust | Mörkt |
|---|---|
| ![Vikt ljust](skisser/vikt-ljust.png) | ![Vikt mörkt](skisser/vikt-morkt.png) |

- Trendvikten stort med graf och tidsväljare, sedan rutorna *7-dagarsmedel*, *I morse* och *Målvikt*, och listan *Vecka för vecka*.
- Ingen fylld knapp.

---

## 4. Mat

Matläget har samma bakgrund, typsnitt, accentfärg, meny och knappar som resten av appen. Skillnaden är bilderna, en något varmare kortyta och illustrationerna.

### 4.1 Receptbläddringen, med foton

| Ljust | Mörkt |
|---|---|
| ![Receptbläddring ljust](skisser/recept-lista-ljust.png) | ![Receptbläddring mörkt](skisser/recept-lista-morkt.png) |

Ordningen uppifrån:

1. **Sökfältet** och knappen **Filter** bredvid.
2. **Favoriter** som en vågrät rad med bildkort. Nästa kort syns delvis, så att det är tydligt att raden går att svepa.
3. **Kategorier** som ett rutnät med tre kolumner, alla synliga utan att svepa. Kategorierna är de nio receptsymboler som appen redan räknar fram ur namn och taggar (`src/recept/kategori.ts`). Ett tryck filtrerar på kategorin. Blir de fler än nio visas de första åtta och en ruta **Visa alla**.
4. **Alla recept** som rader med en bild i 4:3, namn, ≈ kcal, tid och betyg. Sorteringen står till höger och öppnar filterarket.

Ingen fylld knapp. Recept utan foto (Halloumisallad, Linssoppa, Pizza med skinka, Ugnsomelett) visar kategorins illustration.

### 4.2 Receptbläddringen, helt utan foton

| Ljust | Mörkt |
|---|---|
| ![Utan foton ljust](skisser/recept-lista-utan-foton-ljust.png) | ![Utan foton mörkt](skisser/recept-lista-utan-foton-morkt.png) |

- Varje recept visar sin kategoris illustration på kategorins bakgrund. Det blir lugnt och enhetligt, men recept i samma kategori ser likadana ut. Namnet bär skillnaden.
- Det är därför listan har rader och inte ett bildrutnät: utan foton blir ett bildrutnät en vägg av samma symboler (risken från runda 3).

### 4.3 Med aktiva filter

| Ljust | Mörkt |
|---|---|
| ![Filtrerad ljust](skisser/recept-lista-filtrerad-ljust.png) | ![Filtrerad mörkt](skisser/recept-lista-filtrerad-morkt.png) |

- Aktiva filter visas som chips med × under sökfältet, och **Rensa** tar bort alla. Knappen visar antalet: *Filter 3*.
- Med filter visas bara träffarna (*3 av 14*). Favoriter och kategorier kommer tillbaka när filtren rensas.

### 4.4 Filterarket

| Ljust | Mörkt |
|---|---|
| ![Filterark ljust](skisser/filterark-ljust.png) | ![Filterark mörkt](skisser/filterark-morkt.png) |

- Ett bottenark med allt grupperat: **Sortera**, **Kategori** (med små illustrationer), **Tid**, **Protein per portion**, **Kcal per portion**, **Betyg**, **Näringsstatus** (uppskattat, beräknat, kontrollerat) och **Mer** (kolhydrater, med eller utan bild, arkiverade). Taggarna är en rad med pil.
- Alla chips radbryts, inget behöver svepas. Valda chips har bock och accentnyans, så att valet syns utan färg.
- **Visa 2 recept** är arkets fyllda knapp och säger direkt hur många som träffas. **Rensa** är en textknapp.
- Alla filter och sorteringar finns redan i appen, utom *Kategori* (som använder symbolen som redan finns) och *Näringsstatus* (fältet kommer i fas 7d).

### 4.5 Ett recept

| Ljust | Mörkt |
|---|---|
| ![Recept ljust](skisser/recept-ljust.png) | ![Recept mörkt](skisser/recept-morkt.png) |

**Utan foto:**

| Ljust | Mörkt |
|---|---|
| ![Recept utan foto ljust](skisser/recept-utan-foto-ljust.png) | ![Recept utan foto mörkt](skisser/recept-utan-foto-morkt.png) |

- **Stor bild överst** i 4:3: fotot, eller kategorins illustration. Tillbaka, favorit och meny ligger på bilden i runda plattor med 48 dp träffyta. Innehållet glider upp över bilden med rundade hörn.
- **De nya fälten från fas 7d**, diskret och i dämpad text:
  - *Källa och upphovsperson* under namnet: ”Efter Kim Exempel · Påhittade köket” och textknappen **Originalet ↗**, som öppnar originalreceptet i webbläsaren.
  - *Provlagat 3 gånger* och *Anpassat efter originalet* som status med ikon, under betyg, frysvänlig och tid.
  - *Näringsstatus* i fotnoten under nyckeltalen: ”Per portion · näringen är beräknad från ingredienserna”. All näring i recept har ≈, oavsett status (se avsnitt 9). Statusen säger hur säker uppskattningen är.
  - Detaljerna (vad som är anpassat, hela källan) ligger i **Bra att veta**.
- Strukturen från runda 2: inga flikar, *Ingredienser* och *Gör så här* med rubriker som stannar kvar, *Bra att veta* hopfällt, **Planera** (sekundär) och **Börja laga** (fylld) längst ner.

### 4.6 Kokläget

| Ljust | Mörkt |
|---|---|
| ![Kokläge ljust](skisser/koklage-ljust.png) | ![Kokläge mörkt](skisser/koklage-morkt.png) |

- Steget i 32 px, stegets ingredienser i ett varmt kort, stora knappar längst ner (64 px höga).
- En liten bild och receptets namn överst ger värme utan att ta plats. Annat lägger matläget inte till här: kokläget ska vara så rent som möjligt.

---

## 5. Ett verkligt val: kategorirutnätets form

| A. Rutor (i skisserna ovan) | B. Cirklar på ett kort |
|---|---|
| ![Rutor](skisser/recept-lista-ljust.png) | ![Cirklar](skisser/recept-lista-cirklar-ljust.png) |

| | A. Rutor | B. Cirklar |
|---|---|---|
| Känsla | Varmast, mest ”matapp”, samma form som bilderna | Lugnare och kompaktare, mer som ikoner |
| Höjd (9 kategorier) | cirka 500 px | cirka 390 px |
| Första skärmen | Favoriter och två rader kategorier | Favoriter och nästan alla kategorier |
| Risk | Tar mycket plats före *Alla recept* | Illustrationerna blir små (46 px) |

**Rekommendation: A, rutor.** Kategorierna är det nya sättet att hitta ett recept, och rutorna gör dem till en del av bildspråket. Med fler än nio kategorier visas åtta och *Visa alla*, så höjden växer inte.

---

## 6. Förstorad text (130 %)

Rutnäten har en regel som går att bygga: en ruta får aldrig bli smalare än 10,5 rem. Med vanlig text får två rutor plats bredvid varandra. Med 130 % text får de inte det, och rutnätet blir en kolumn av sig självt. Kategorirutnätet behåller tre kolumner, och långa namn bryts på två rader.

| Idag | Insikter | Receptbläddringen |
|---|---|---|
| ![Idag 130 %](skisser/idag-130-ljust.png) | ![Insikter 130 %](skisser/insikter-130-ljust.png) | ![Recept 130 %](skisser/recept-lista-130-ljust.png) |

- **Idag:** rutorna blir en kolumn. Inget klipps, men sidan blir längre.
- **Insikter:** *Förbränning* och *Följsamhet* hamnar under varandra.
- **Receptbläddringen:** favoritraden och listan fungerar. Kategorinamnen bryts.
- Rundmätaren och graferna har fast storlek, bara texten växer.

---

## 7. Kontrast

Räknat med samma formel som appens `src/lib/kontrast.ts` (WCAG 2.x). Krav: text 4,5:1, grafik och kontroller 3:1, i båda lägena. Bara nya eller ändrade par står här. Illustrationernas bakgrunder bär ingen text (namnen står under), så där kontrolleras linjen mot bakgrunden som grafik.

| Används till | Par | Krav | Ljust | Mörkt |
|---|---|---|---|---|
| Text på sidan | `text` på `bakgrund` | 4,5 | 15,4 | 16,3 |
| Dämpad text på sidan | `text-svag` på `bakgrund` | 4,5 | 7,1 | 9,5 |
| Dämpad text i rutor och listor | `text-svag` på `yta` | 4,5 | 8,2 | 8,2 |
| Dämpad text på högre yta (fält, segment) | `text-svag` på `yta-hog` | 4,5 | 7,3 | 7,1 |
| Gran (textknapp, vald) i rutor | `accent` på `yta` | 4,5 | 6,8 | 9,2 |
| Gran på sidan | `accent` på `bakgrund` | 4,5 | 5,9 | 10,7 |
| Text på sekundär knapp och valt filter | `pa-accent-yta` på `accent-yta` | 4,5 | 9,6 | 9,6 |
| Text på huvudknapp | `accent-text` på `accent` | 4,5 | 6,8 | 7,9 |
| Data: tal, trendlinje, fylld båge | `data` på `yta` | 4,5 | 7,6 | 8,7 |
| Data: vägningar och planerat (rand) | `data-svag` på `yta` | 3,0 | 3,8 | 4,0 |
| Kontur (kryssrutor, inaktiva ikoner, ring) | `kontur` på `yta` | 3,0 | 4,1 | 5,1 |
| Kontur på sidan (chips, sökfält) | `kontur` på `bakgrund` | 3,0 | 3,5 | 5,9 |
| Text i rutor | `text` på `yta` | 4,5 | 17,9 | 14,0 |
| Text på varmt kort | `text` på `varm-yta` | 4,5 | 17,2 | 14,1 |
| Dämpad text på varmt kort | `text-svag` på `varm-yta` | 4,5 | 7,9 | 8,2 |
| Dämpad text på högre varm yta | `text-svag` på `varm-yta-hog` | 4,5 | 7,1 | 7,3 |
| Gran på varmt kort (hjärta, textknapp) | `accent` på `varm-yta` | 4,5 | 6,5 | 9,2 |
| Kontur på varmt kort | `kontur` på `varm-yta` | 3,0 | 3,9 | 5,1 |
| Planerat på varmt kort | `data-svag` på `varm-yta` | 3,0 | 3,7 | 4,0 |
| Illustration: linje på sandbakgrund | `ill-linje` på `ill-bg-sand` | 3,0 | 12,1 | 11,8 |
| Illustration: linje på salviabakgrund | `ill-linje` på `ill-bg-salvia` | 3,0 | 11,9 | 11,6 |
| Illustration: linje på aprikosbakgrund | `ill-linje` på `ill-bg-aprikos` | 3,0 | 11,8 | 11,7 |
| Ikon på knapp över bild | `pa-bild-text` på `pa-bild-yta` | 4,5 | 17,9 | 14,0 |

Alla par klarar kravet i båda lägena. Det svagaste är `kontur` på sidan i ljust läge (3,5:1).

---

## 8. Granskning

### Vad som håller ihop konceptet

- **En grund under båda lägena.** Samma bakgrund, gran bara på handlingar, blågrå data, Bricolage och Inter, rundning 28 px, samma ikoner, meny, knappar och rörelse. Byter man flik byter man innehåll, inte app.
- **Bricolage i båda lägena.** Receptnamnet och ”Favoriter” har samma rubriktypsnitt som ”90,0” och ”Att göra”. Värmen i matläget kommer från bilderna, inte från ett eget typsnitt. Det var skälet att välja bort Fraunces.
- **Samma regler för status överallt.** ≈ för uppskattat (och för all näring i recept), ring för planerat, ”–” för okänt, fylld båge och rand i båda mätarna.
- **Knapphierarkin.** Högst en fylld knapp per vy, kontrollerat vy för vy:

| Vy | Fylld knapp |
|---|---|
| Idag före | Registrera morgonen |
| Idag efter, Handla, Vikt, receptbläddringen | ingen |
| Registreringen | Spara |
| Vecka | + Planera |
| Insikter | Uppfattat |
| Filterarket | Visa 2 recept |
| Ett recept | Börja laga |
| Kokläget | Nästa |

- **Träffytor.** Allt som går att trycka på har minst 48 dp, också hjärtat på favoritkorten (synligt 40 px, osynlig marginal till 48), kryssen i aktiva filter (32 px synligt, 48 px träffyta) och plusknappen i *Pass i dag*.
- **Offline.** Typsnitt, ikoner och illustrationer följer med appen som filer. Foton är användarens egna och ligger i IndexedDB som i dag. Länken *Originalet* öppnas bara när du trycker på den, i webbläsaren, och appen hämtar inget själv.

### Vad som kan krocka mellan lägena, och hur det är löst

| Krock | Lösning |
|---|---|
| **Två kortytor kan se ut som två appar.** | Den varma ytan (`#fffaf3`) ligger mycket nära den vita och används bara i Recept-fliken och kokläget. I mörkt läge är skillnaden nästan osynlig. Bakgrunden är densamma. |
| **Bilder i datavyerna.** Mat syns även på Idag och i Vecka. | Bilder bara i Recept-fliken, i kokläget och på *Laga*-raden i Vecka (där en tillagning är en handling med ett recept). Måltider i Idag och Vecka är text med markör. |
| **Illustrationernas varma toner kan läsas som varning eller värdering.** | De finns bara i bilder, aldrig på tal, mätare eller grafer. Varning och fel har alltid ikon och text. |
| **Stora tal finns i båda lägena** men betyder olika saker. | Jättetalet (80 px) bara i datavyerna. Receptets nyckeltal är 20 px i en rad, som i runda 2. |
| **Rundningen.** C ville ha större rundning, B hade redan 28 px. | 28 px på kort och rutor i båda lägena. Matläget får sin mjukare form av bildernas hörn (20 px), kategorirutorna (24 px) och arket som glider upp över receptbilden. |
| **Receptet öppnas från Idag och Vecka.** Hoppet från datavy till bildvy kan kännas som ett byte av app. | Samma sidhuvud, typsnitt och knappar. Bilden är det enda som är nytt, och den finns redan i receptet i dag när det har en bild. |
| **Utan foton tappar matläget sin glädje.** | Kategoriillustrationerna och de tre dämpade bakgrunderna. Listan är rader, inte ett bildrutnät, så att den håller även utan foton (se 4.2). |

### Följder för dokumenten

Del 1 är byggd i version 0.10.0, och dokumenten är ändrade (se avsnitt 11). När konceptet byggdes behövde `DESIGNPRINCIPER.md` avsnitt 11 och `KONCEPT.md` ändras på fyra punkter:
- typskalan får sju steg (80 och 36 px ersätter 52 px, se avsnitt 2)
- Rutnät och Rundmätare blir nya byggstenar
- *Mat i dag* och *Aktivitet* på Idag ersätts av rutnätet
- receptlistan får favoritrad, kategorirutnät och filterark i stället för filterknappar

---

## 9. Öppna frågor

**Besvarade**

| Fråga | Svar |
|---|---|
| 2. ≈ vid beräknad näring | **≈ på all näring i recept, även kontrollerad.** Även ett noggrant beräknat värde är en uppskattning, eftersom portioner och råvaror varierar. Statusen (uppskattat, beräknat, kontrollerat) säger hur säker uppskattningen är. Skisserna visar redan ≈ på receptets nyckeltal. |
| 4. Egna foton | **Bara egna bilder i repot, aldrig bilder från receptsidor.** Foton behövs inte för att bedöma konceptet. Skisserna behåller de ritade platshållarna. |

**Öppna**

1. **Kategorirutnätet: A (rutor) eller B (cirklar)?** Rekommendationen är A (avsnitt 5). Besvaras efter PDF:en.
2. **Kategorin räknas fram ur namn och taggar** (Fläskfilé med rotfrukter blir *Övrigt*, Tortillapizza blir *Tacos och wraps*). Räcker det för rutnätet, eller vill du senare kunna välja kategori själv? Det vore en ny funktion och ingår inte här.
3. **Den varma kortytan i matläget.** Är skillnaden mot de vita korten lagom, för svag eller onödig? Utan den blir matläget bara bilder och illustrationer på samma vita kort. Besvaras efter PDF:en.

---

## 10. Skapa om bilderna

Koden finns i `skisskod/` och bygger på skisskoden från runda 2 och 3. Den behöver Playwright och de här paketen i en egen mapp (följer inte med appen):
- `@material-symbols/svg-400` (Apache 2.0)
- `@fontsource-variable/bricolage-grotesque` (SIL OFL 1.1)
- `marked` (för PDF:en)

```bash
SKISS_PAKET=<mapp med node_modules> node docs/design/runda4/skisskod/skisser.mjs
```

```bash
python3 docs/design/runda4/skisskod/komprimera.py
```

```bash
node docs/design/runda4/skisskod/kontrast.mjs
```

```bash
SKISS_PAKET=<mapp med node_modules> node docs/design/runda4/skisskod/dokument.mjs
```

- `palett.mjs`: färgerna och paren som kontrastkontrolleras
- `kontrast.mjs`: räknar kontrasten och skriver tabellen i avsnitt 7
- `grund.mjs`: typsnitt, stil, recepten i skisserna, rutor och rundmätaren
- `illustrationer.mjs`: kategoriillustrationerna och receptbilden i 4:3 (foto eller illustration)
- `vyer-data.mjs`: Idag, registreringen, Vecka, Handla, Insikter och Vikt
- `vyer-mat.mjs`: receptbläddringen, filterarket, receptet och kokläget
- `extra.mjs`: bilden av grunden
- `skisser.mjs`: tar alla bilder. `komprimera.py`: minskar dem till 200 färger. `dokument.mjs`: gör PDF:en

---

## 11. Byggt: del 1 (version 0.10.0)

Grunden och datavyerna är byggda i appen. Bilderna i `byggt/` är tagna i den riktiga appen med påhittad data, onsdag 9 december 2026 kl. 08.12, på en 412 px bred skärm. Matvyerna har bara fått det som följer av grunden; resten byggs i del 2.

**Användarens sex ändringar mot skisserna**
1. Uppgifterna med tid (ta fram ur frysen, laga) står direkt under översta rutan på Idag. Betygsfrågan står under rutnätet.
2. Trendvikten är 60 px på Idag (80 px på Vikt och för takten i Insikter). Proteinet i Energi-rutan har lika stort tal som kcal.
3. Spara i registreringen syns med tangentbordet uppe. Nedre menyn göms medan tangentbordet är uppe, i hela appen.
4. Veckoremsan visar kcal bara för dagar som har varit och för i dag.
5. Handla är tätare, och Lägg till vara täcker aldrig sista raden.
6. Förbränningen avrundas till närmaste 50 kcal.

**Datavyerna**

| Vy | Ljust | Mörkt |
|---|---|---|
| idag | ![idag-ljust](byggt/idag-ljust.png) | ![idag-morkt](byggt/idag-morkt.png) |
| registrering | ![registrering-ljust](byggt/registrering-ljust.png) | ![registrering-morkt](byggt/registrering-morkt.png) |
| vecka | ![vecka-ljust](byggt/vecka-ljust.png) | ![vecka-morkt](byggt/vecka-morkt.png) |
| handla | ![handla-ljust](byggt/handla-ljust.png) | ![handla-morkt](byggt/handla-morkt.png) |
| insikter | ![insikter-ljust](byggt/insikter-ljust.png) | ![insikter-morkt](byggt/insikter-morkt.png) |
| vikt | ![vikt-ljust](byggt/vikt-ljust.png) | ![vikt-morkt](byggt/vikt-morkt.png) |
| aktivitet | ![aktivitet-ljust](byggt/aktivitet-ljust.png) | ![aktivitet-morkt](byggt/aktivitet-morkt.png) |
| vanor | ![vanor-ljust](byggt/vanor-ljust.png) | ![vanor-morkt](byggt/vanor-morkt.png) |
| matt | ![matt-ljust](byggt/matt-ljust.png) | ![matt-morkt](byggt/matt-morkt.png) |
| installningar | ![installningar-ljust](byggt/installningar-ljust.png) | ![installningar-morkt](byggt/installningar-morkt.png) |
| idag före registreringen | ![idag-fore-ljust](byggt/idag-fore-ljust.png) | ![idag-fore-morkt](byggt/idag-fore-morkt.png) |

**Passvyerna**

| Vy | Ljust | Mörkt |
|---|---|---|
| nytt pass | ![pass-nytt-ljust](byggt/pass-nytt-ljust.png) | ![pass-nytt-morkt](byggt/pass-nytt-morkt.png) |
| befintligt pass | ![pass-ljust](byggt/pass-ljust.png) | ![pass-morkt](byggt/pass-morkt.png) |
| träningsprogrammets granskning | ![program-granskning-ljust](byggt/program-granskning-ljust.png) | ![program-granskning-morkt](byggt/program-granskning-morkt.png) |

**Tom data, saknade värden och 130 % text**

| Första dagen (tom data) | Saknade värden | 130 % text |
|---|---|---|
| ![idag-tom-ljust](byggt/idag-tom-ljust.png) | ![idag-saknas-ljust](byggt/idag-saknas-ljust.png) | ![idag-stor-ljust](byggt/idag-stor-ljust.png) |
| ![vecka-tom-ljust](byggt/vecka-tom-ljust.png) | ![idag-saknas-morkt](byggt/idag-saknas-morkt.png) | ![vecka-stor-ljust](byggt/vecka-stor-ljust.png) |
| ![insikter-tom-ljust](byggt/insikter-tom-ljust.png) |  | ![insikter-stor-ljust](byggt/insikter-stor-ljust.png) |
| ![vikt-tom-ljust](byggt/vikt-tom-ljust.png) |  | ![vikt-stor-ljust](byggt/vikt-stor-ljust.png) |
| ![aktivitet-tom-ljust](byggt/aktivitet-tom-ljust.png) |  | ![handla-stor-ljust](byggt/handla-stor-ljust.png) |
|  |  | ![registrering-stor-ljust](byggt/registrering-stor-ljust.png) |

**Matvyerna med den nya grunden** (före del 2; så här ser de ut nu: avsnitt 12)

| Receptlistan | Receptet | Kokläget |
|---|---|---|
| ![receptlista-ljust](byggt/receptlista-ljust.png) | ![recept-ljust](byggt/recept-ljust.png) | ![koklage-ljust](byggt/koklage-ljust.png) |

**Kontroller** (`skisskod/kontroll.mjs`)

Tangentbordet efterliknas genom att fönstret görs lägre medan ett fält har fokus, som när Chrome på Android krymper sidan.

| Kontroll | Resultat |
|---|---|
| Registreringen: Spara syns med tangentbordet uppe, menyn är dold | OK |
| Recept: menyn syns utan fokus och med fokus utan tangentbord, göms med tangentbordet uppe, kommer tillbaka när det stängs | OK |
| Handla: sista raden är fri från Lägg till vara, även med Ångra-raden | OK |
| Handla: avbockning vibrerar en gång | OK |
| Ta bort animationer: ingen vibration, inga glidande tal, rörelsetiden 0 | OK |

| Registreringen, tangentbordet uppe | Recept, söket med tangentbordet uppe | Handla, rullad till botten |
|---|---|---|
| ![kontroll-registrering-tangentbord](byggt/kontroll-registrering-tangentbord.png) | ![kontroll-recept-tangentbord](byggt/kontroll-recept-tangentbord.png) | ![kontroll-handla-botten](byggt/kontroll-handla-botten.png) |

**Skapa om bilderna** (utvecklingsservern måste vara igång: `npm run dev`)

```bash
node docs/design/runda4/skisskod/byggt.mjs docs/design/runda4/byggt
```

```bash
node docs/design/runda4/skisskod/kontroll.mjs docs/design/runda4/byggt
```

```bash
python3 docs/design/runda4/skisskod/komprimera.py byggt
```

`byggt.mjs` tar alla vyer i fem scenarier (vanlig, före registreringen, saknade värden, tom data, 130 % text). Bara ett urval ligger i repot. `fixtur.mjs` har den påhittade datan som båda skripten använder.

---

## 12. Byggt: del 2 (version 0.11.0)

Matvyerna är byggda i appen. Bilderna i `byggt-mat/` är tagna i den riktiga appen med påhittade recept, onsdag 9 december 2026 kl. 08.12, på en 412 px bred skärm. *Foton* är tallrikar som ritas i webbläsaren, aldrig bilder från nätet eller från receptsidor. Utan foto visas kategorins illustration.

**Användarens ändringar mot skisserna**
1. Genvägarna är en kompakt rad med fyra knappar: Snabbt (högst 30 min), Proteinrikt (minst 40 g protein), Meal prep (taggen Meal prep) och Helgmat (taggen Helg). De slår bara på befintliga filter, som sedan syns som chips.
2. Favoriter är högst två bildkort, sedan **Visa alla favoriter**. Avsnittet döljs utan favoriter.
3. Kategorierna är cirklar i fyra kolumner, bara de som har recept. Inget behöver svepas.
4. Taggarna är en fast lista: Vardag, Helg, Meal prep och Frysvänligt. Importen varnar för andra taggar.
5. I filterarket ligger näringsstatus, bild, arkiverade och kolhydrater under **Mer**, som är hopfällt från början.
6. Gratäng har en egen illustration. Laga-raden i Vecka och alla andra ställen visar kategorins illustration när fotot saknas.
7. Receptet utan foto har ett sidhuvud som är ungefär hälften så högt. Under namnet står bara källa, betyg, Frysvänlig och tid. Resten ligger i Bra att veta. Planera och Börja laga ligger i en knapprad som alltid syns.
8. Foton dämpas bara lätt i mörkt läge.
9. Målvikt under Vikt står kvar utan mål och leder till inställningen.

**Receptbläddringen**

| Vy | Ljust | Mörkt |
|---|---|---|
| 14 recept med foton | ![receptlista-14-ljust](byggt-mat/receptlista-14-ljust.png) | ![receptlista-14-morkt](byggt-mat/receptlista-14-morkt.png) |
| 14 recept utan foton | ![receptlista-14-utan-foton-ljust](byggt-mat/receptlista-14-utan-foton-ljust.png) | ![receptlista-14-utan-foton-morkt](byggt-mat/receptlista-14-utan-foton-morkt.png) |
| 60 recept | ![receptlista-60-ljust](byggt-mat/receptlista-60-ljust.png) | ![receptlista-60-utan-foton-morkt](byggt-mat/receptlista-60-utan-foton-morkt.png) |
| 0 recept | ![receptlista-0-ljust](byggt-mat/receptlista-0-ljust.png) | ![receptlista-0-morkt](byggt-mat/receptlista-0-morkt.png) |
| Kategorin Gryta och genvägen Meal prep | ![receptlista-filtrerad-ljust](byggt-mat/receptlista-filtrerad-ljust.png) | ![receptlista-filtrerad-morkt](byggt-mat/receptlista-filtrerad-morkt.png) |

**Filterarket**

| Vy | Ljust | Mörkt |
|---|---|---|
| Filterarket | ![filterark-ljust](byggt-mat/filterark-ljust.png) | ![filterark-morkt](byggt-mat/filterark-morkt.png) |
| Mer utfällt | ![filterark-mer-ljust](byggt-mat/filterark-mer-ljust.png) | ![filterark-mer-morkt](byggt-mat/filterark-mer-morkt.png) |
| Taggarket | ![taggark-ljust](byggt-mat/taggark-ljust.png) | ![taggark-morkt](byggt-mat/taggark-morkt.png) |

**Receptet och kokläget**

| Vy | Ljust | Mörkt |
|---|---|---|
| Receptet med foto | ![recept-ljust](byggt-mat/recept-ljust.png) | ![recept-morkt](byggt-mat/recept-morkt.png) |
| Receptet utan foto | ![recept-utan-foto-ljust](byggt-mat/recept-utan-foto-ljust.png) | ![recept-utan-foto-morkt](byggt-mat/recept-utan-foto-morkt.png) |
| Som på skärmen (knappraden längst ner) | ![recept-skarm-ljust](byggt-mat/recept-skarm-ljust.png) | ![recept-utan-foto-skarm-ljust](byggt-mat/recept-utan-foto-skarm-ljust.png) |
| Bra att veta utfällt | ![recept-bra-att-veta-ljust](byggt-mat/recept-bra-att-veta-ljust.png) |  |
| Kokläget, ett steg | ![koklage-ljust](byggt-mat/koklage-ljust.png) | ![koklage-morkt](byggt-mat/koklage-morkt.png) |
| Kokläget, ingredienserna | ![koklage-ingredienser-ljust](byggt-mat/koklage-ingredienser-ljust.png) | ![koklage-ingredienser-morkt](byggt-mat/koklage-ingredienser-morkt.png) |

**Vecka och Vikt**

| Vy | Ljust | Mörkt |
|---|---|---|
| Laga-raden med foto och utan foto | ![vecka-laga-ljust](byggt-mat/vecka-laga-ljust.png) | ![vecka-laga-utan-foto-morkt](byggt-mat/vecka-laga-utan-foto-morkt.png) |
| Målvikt utan mål | ![vikt-malvikt-ljust](byggt-mat/vikt-malvikt-ljust.png) | ![vikt-malvikt-morkt](byggt-mat/vikt-malvikt-morkt.png) |

**130 % text**

| Receptlistan | 60 recept | Filterarket | Receptet | Kokläget |
|---|---|---|---|---|
| ![receptlista-14-stor-ljust](byggt-mat/receptlista-14-stor-ljust.png) | ![receptlista-60-utan-foton-stor-ljust](byggt-mat/receptlista-60-utan-foton-stor-ljust.png) | ![filterark-stor-ljust](byggt-mat/filterark-stor-ljust.png) | ![recept-stor-ljust](byggt-mat/recept-stor-ljust.png) | ![koklage-stor-ljust](byggt-mat/koklage-stor-ljust.png) |

**Kontroller** (`skisskod/kontroll-mat.mjs`, med normal och 130 % text)

| Kontroll | Resultat |
|---|---|
| Receptlistan, filterarket (med Mer utfällt), receptet med och utan foto och kokläget: inget svep i sidled | OK |
| Samma vyer: alla knappar och länkar har minst 48 × 48 px träffyta | OK |
| Samma vyer: högst en fylld knapp | OK |
| Receptlistan: kategorierna står i fyra kolumner, även med 130 % text | OK |
| Receptet: knappraden täcker aldrig sista innehållet | OK |
| Saknad näring och tid visas som –, aldrig 0, i listan och på receptet | OK |
| Ta bort animationer: rörelsetiden är 0 och genvägarna har ingen övergång | OK |

Kontrasten för de nya paren (vald genväg och filter, vald favorit på knapp över bild) kontrolleras i `src/stil/tokens.test.ts`.

**Skapa om bilderna** (utvecklingsservern måste vara igång: `npm run dev`)

```bash
node docs/design/runda4/skisskod/byggt-mat.mjs docs/design/runda4/byggt-mat
```

```bash
node docs/design/runda4/skisskod/kontroll-mat.mjs
```

```bash
python3 docs/design/runda4/skisskod/komprimera.py byggt-mat
```

`byggt-mat.mjs` tar fler bilder än de som ligger i repot. `fixtur-mat.mjs` har de påhittade recepten (0, 14 eller 60, med eller utan ritade foton).
