# Designrunda 2: struktur och hierarki

> **Reviderade skisser (steg 1b).** Underlag för beslut. Inget i appen är ändrat ännu.
> Avsnitt 2–6 är den reviderade versionen efter dina svar och rättningar, i ljust och mörkt läge. Avsnitt 7–10 är det första förslaget med granskningen av appen som den ser ut i dag. Där de två skiljer sig gäller revideringen.
> All data i bilderna är påhittad.
>
> **Allt i en fil:** [`designrunda-2.pdf`](designrunda-2.pdf) har hela texten och alla bilder sida vid sida. Den kan laddas upp direkt hos en AI-assistent.

## Innehåll

1. [Så togs bilderna fram](#1-så-togs-bilderna-fram)
2. [Revidering: beslut och rättningar](#2-revidering-beslut-och-rättningar)
3. [Reviderade skisser](#3-reviderade-skisser)
4. [Med nästan ingen data (vecka 1)](#4-med-nästan-ingen-data-vecka-1)
5. [Rörelse och återkoppling](#5-rörelse-och-återkoppling)
6. [Övriga vyer efter revideringen](#6-övriga-vyer-efter-revideringen)
7. [Det övergripande problemet](#7-det-övergripande-problemet)
8. [Byggstenarna](#8-byggstenarna)
9. [Vy för vy: granskning och första förslaget](#9-vy-för-vy-granskning-och-första-förslaget)
10. [Vad som inte ändras](#10-vad-som-inte-ändras)
11. [Öppna frågor](#11-öppna-frågor)
12. [Skapa om bilderna](#12-skapa-om-bilderna)

---

## 1. Så togs bilderna fram

**Data.** Appen fylldes med drygt åtta veckors påhittad data (12 oktober – 10 december 2026) med appens egna funktioner. Det gäller:
- ett viktnedgångsprogram med ändrat energimål
- vägningar med luckor, steg, sömn och skalor
- tio påhittade recept, med tillagningar och måltider varje vecka
- matsalsluncher, restaurang och julbord
- extra och alkohol, sjukdagar och andra markerade dagar
- ett träningsprogram med pass och tester
- fyra vanor och midjemått
- ett godkänt och utvärderat förslag och ett aktivt förslag

Skriptet som fyller appen ligger **utanför repot**, som du bad om.

**Före** (`fore/`): skärmdumpar av den riktiga appen, torsdag 10 december kl. 07.50. Söndagsgenomgången är tagen söndag 6 december.

**Första förslaget** (`efter/`) och **reviderade skisser** (`reviderad/`) är statiska sidor med appens egna färger, typsnitt och avstånd från `src/stil/tokens.css`. De reviderade skisserna använder dessutom de få tokenändringar som föreslås i 2.4. De finns i ljust och mörkt läge (`…-ljust.png`, `…-morkt.png`).

**Den rosa streckade linjen** visar var första skärmen slutar på en vanlig Android-telefon (412 × 915 punkter, ovanför menyn). Allt under linjen kräver att man rullar. Bilderna visar hela sidan, så att man ser hur lång den är. Bilder av bottenark, avbockning och rullning visar bara skärmen.

---

## 2. Revidering: beslut och rättningar

### 2.1 Dina svar på frågorna

| Fråga | Beslut | Så syns det |
|---|---|---|
| 1. + Aktivitet i + Lägg till? | Ja. ”+ Pass” finns kvar som genväg under Aktivitet på Idag. | Arket har fem val: Extra, Alkohol, Mellanmål, Aktivitet, Markera dag (3.3). |
| 2. Flikar i receptet? | Nej. Allt under varandra med rubriker som stannar kvar vid rullning. *Bra att veta* hopfällt längst ner. Övriga knappar i menyn ⋮. | 3.6, med en bild av receptet rullat till stegen. |
| 3. Fälla ihop dagar som varit? | Ja, även under söndagsgenomgången. | Vecka (3.4). När söndagsgenomgången öppnar Vecka är dagarna som varit också ihopfällda. |
| 4. Stort tal i Vanor? | Nej. Senaste veckan som punkter per vana. Fyraveckorsrutnätet i detaljvyn, i större format. | Beskrivet i 6. |
| 5. Byggordningen | Godkänd. | Se 11. |

### 2.2 UX-rättningar

| | Rättning | Så är det gjort |
|---|---|---|
| **A** | Pillerform bara för det som går att trycka på. | Status är nu text med en liten ikon, utan ram: ”✓ I linje med planen”, ”↘ −0,6 kg senaste veckan”, ”I dag” i Vecka och receptets betyg och taggar. Pillerform har bara det som går att trycka på: *Kyl och frys*, *Veckorapport*, flikarna i Utveckling och knapparna. |
| **B** | Stort huvudtal bara där det finns ett verkligt nyckeltal. | Stort tal finns på Idag (trendvikt), Insikter (takt), söndagen (trendvikt) och, enligt första förslaget, Vikt, Aktivitet och Mått. Vecka har inget stort tal: veckoremsan är huvudbudskapet. Handla har en tunn rad med mätare i sidhuvudet (”16 av 17 kvar ▬ 1 i korgen”). Inställningar och Vanor beskrivs i 6. |
| **C** | Recept utan bild: liten symbol bredvid namnet. | En symbol på 40 px till vänster om receptnamnet. Ingen stor tom bildyta. Ett recept med bild visar bilden överst som i dag. |
| **D** | Veckoremsan. | Punkterna förklaras direkt under remsan. Planerade kcal är ljusare och har ≈, ätna kcal är halvfeta. Ett tryck på en dag rullar dit, och en dag som varit fälls ut. Talformatet är ”1 730” överallt, även i remsan. |
| **E** | Inga krypiska tal. | ”Troligen mellan −0,5 och −0,8 kg per vecka”. Prognos: ”88 kg · troligen vecka 2–4”, som appens egen prognostext. ”Energimålet sänktes 150 kcal · takten nu −0,6, före −0,3”. Förslaget: ”Nu 6 200 steg per dag · mål 8 000”, och ”Förut 8 300” i texten. |
| **F** | Texten ovanför mätarna på Idag. | Bara ätet och mål: ”≈ 420 kcal ätet” till vänster och ”mål 1 850–2 050” till höger. Det planerade syns bara som den randiga delen av mätaren. Innan något ätits står ”Inget ätet ännu”, aldrig 0. |
| **G** | Minst 48 dp träffyta. | Alla länkar (”Vecka ›”, ”+ Pass”, ”Därför ›”, ”Måltider ›”) har 48 px hög träffyta. Det gäller även stjärnorna, kryssrutorna i Handla, ikonknapparna och portionsväljaren. Synliga knappar på 36–40 px har osynlig marginal upp till 48. + Lägg till i Vecka är en tonad knapp på varje dag. |
| **H** | Varje vy med nästan ingen data. | Insikter och Vecka i programmets första vecka, i avsnitt 4. |

### 2.3 UI-förbättringar

| | Förbättring | Så är det gjort |
|---|---|---|
| 1 | Tydligare steg mellan ytor | Bakgrunden är ett steg mörkare (varmgrå). Kort och listor är nästan vita. I mörkt läge är bakgrunden mörkare och korten något ljusare. |
| 2 | Läsbar text | All text är minst 13 px. Dämpad text är mörkare (6,7:1 mot bakgrunden, i dag 5,9:1). Färre små grå rader: underlag och förklaringar ligger en rad in. |
| 3 | Avsnittsrubriker | 16 px, halvfet, mörk text. Antal står efter rubriken i dämpad text (”Att göra 2”). Mer luft ovanför varje avsnitt. |
| 4 | Ikonbehållare | Alltid 40 × 40 px med samma rundning. Handlingar (frysen, betyg, Laga, valen i arket) har ljus accentnyans. Information (pass, steg, förändringar) är neutral med mörk ikon. |
| 5 | Knappar | Huvudknapp: fylld gran (*Registrera morgonen*, *Börja laga*, *Uppfattat*, *Nästa*). Sekundär: tonad med mörk grön text (*Lägg till*, *Klar*, *Planera*). Tertiär: text (*Påminn nästa vecka*). Högst en huvudknapp per vy. |
| 6 | Grafer | Trendlinjen är 3 px. Slutpunkten är större, har en ring och visar värdet. Stödlinjerna är streckade och diskreta, och axeltexten är 13 px. Prognosen i Insikter är streckad. |
| 7 | Marginal och avdelare | 20 px sidmarginal. Avdelare bara i långa listor (Handla, dagar som varit) och då indragna. Måltider, förändringar och val står utan linjer. |
| 8 | Rörelse och återkoppling | Beskrivet i avsnitt 5. |

### 2.4 Föreslagna ändringar i `tokens.css`

Revideringen kräver några få nya värden. De står samlade i `skisskod/reviderad-komponenter.mjs` (`TOKENFORSLAG`) och läggs i `tokens.css` när det byggs. Inga andra nya värden används.

| Token | Ljust i dag | Ljust förslag | Mörkt i dag | Mörkt förslag |
|---|---|---|---|---|
| `--bakgrund` | `#f4f3ef` (gra-100) | `#eae8e2` (gra-200) | `#131513` | `#0e100e` *(ny)* |
| `--yta` (kort, listor) | `#fbfaf7` (gra-50) | `#fefdfb` *(ny gra-25)* | `#1b1e1b` | `#1e211e` *(ny)* |
| `--yta-hog` (inne i kort) | `#eae8e2` | `#efede8` (gra-150) | `#232723` | `#2b2f2b` |
| `--yta-hogst` | `#dcd9d1` | oförändrad | `#2b2f2b` | `#323631` |
| `--text-svag` | `#5c5f58` | `#4d5049` *(ny)* | `#a6a9a2` | `#b4b7b0` *(ny)* |
| `--kontur` | `#85887f` | `#7c7f77` *(ny, för 3:1 mot den mörkare bakgrunden)* | `#8b8f88` | oförändrad |
| `--t-liten` | 12 px | 13 px | | |
| `--sidmarginal` | 16 px | 20 px | | |
| `--t-avsnitt` *(ny)* | | 16 px (= `--t-brod`) | | |
| `--avdelare` *(ny)* | | gra-150 | | morkgra-300 |
| `--spar` *(ny, mätarens spår)* | | gra-200 | | morkgra-300 |
| `--invers-yta`, `--invers-text`, `--invers-accent` *(nya, snackbar)* | | gra-800, gra-50, gran-200 | | morkgra-900, gra-900, gran-600 |

**Kontrast.** Alla par som `tokens.test.ts` kontrollerar klarar kraven med de nya värdena, i båda lägena. Det gäller text 4,5:1 och grafik 3:1. Några exempel, ljust läge:
- dämpad text på bakgrund 6,7:1 (i dag 5,9:1), på kort 8,1:1
- accent på bakgrund 5,6:1
- data på kort 7,5:1
- kontur mot bakgrund 3,3:1
- snackbarens text 13,4:1

Kontrasten mellan kort och bakgrund ökar från 1,06 till 1,21 i ljust läge och från 1,09 till 1,18 i mörkt.

---

## 3. Reviderade skisser

Varje vy visas som den ser ut i dag, i ljust läge och i mörkt läge.

**Sidans längd i skärmar** (ungefär, med samma data):

| Vy | I dag | Första förslaget | Reviderat |
|---|---|---|---|
| Idag | 1,6 | 1,4 | 1,5 |
| Idag före registrering | 1,4 | – | 1,4 |
| Vecka | 3,7 | 1,8 | 2,3 |
| Handla | 2,4 | 1,7 | 2,0 |
| Ett recept | 2,4 | 1,2 | 1,6 |
| Insikter | 3,0 | 2,1 | 2,2 |
| Söndag, steg 1 | 2,1 | 1,9 | 2,2 |

Det reviderade är något längre än det första förslaget, av tre skäl:
- Mer luft, 13 px text och 48 px träffytor tar plats.
- Vecka visar nu hela veckan, med söndag.
- Receptet visar instruktionerna på samma sida i stället för i en flik.

Söndagen blir lika lång som i dag men visar mätare, punkter och nyckeltal i stället för en tabell med 17 rader. Första skärmen visar fortfarande det viktigaste i varje vy.

### 3.1 Idag

| I dag | Reviderat, ljust | Reviderat, mörkt |
|---|---|---|
| ![Idag i dag](fore/idag.png) | ![Idag ljust](reviderad/idag-ljust.png) | ![Idag mörkt](reviderad/idag-morkt.png) |

- **Trendvikt** stort, med status som text: ”↘ −0,6 kg senaste veckan”. Grafen har tydlig slutpunkt. Raden under visar morgonens registrering och leder in till den.
- **Att göra** har frysportionen (öppnar samma blad som i dag) och betygsfrågan med fem stjärnor på 48 px och ett kryss för att stänga, precis som i dag.
- **Mat i dag**: planerade kcal är ljusare med ≈. Mätarna visar bara ätet och mål (F). Förklaringen står under kortet, bredvid knappen **+ Lägg till**.
- **Aktivitet**: dagens pass med en sekundär knapp *Klar*, och gårdagens steg med mätare mot stegmålet. ”+ Pass” är kvar som genväg i rubriken.

### 3.2 Idag före morgonregistreringen

| I dag | Reviderat, ljust | Reviderat, mörkt |
|---|---|---|
| ![Idag före registrering i dag](fore/idag-fore.png) | ![Idag före ljust](reviderad/idag-fore-ljust.png) | ![Idag före mörkt](reviderad/idag-fore-morkt.png) |

- Kortet överst har vyns enda huvudknapp, *Registrera morgonen*. Det som saknas står som status med ikon: ”Vikt i dag saknas”, ”Steg i går saknas”.
- Inget stort tal förrän det finns ett värde.
- Mätarna visar bara det planerade och ”Inget ätet ännu”.

### 3.3 + Lägg till

| Ljust | Mörkt |
|---|---|
| ![Lägg till ljust](reviderad/lagg-till-ljust.png) | ![Lägg till mörkt](reviderad/lagg-till-morkt.png) |

- Fem val i en lista med ikon i accentnyans: **Extra**, **Alkohol**, **Mellanmål**, **Aktivitet**, **Markera dag**. Varje val öppnar samma blad som i dag.
- **Redan tillagt i dag** visar det som finns, så att det går att ändra eller ta bort utan att leta.
- Samma ark öppnas från Idag och från varje dag i Vecka, med dagens datum i rubriken.

### 3.4 Vecka

| I dag | Reviderat, ljust | Reviderat, mörkt |
|---|---|---|
| ![Vecka i dag](fore/vecka.png) | ![Vecka ljust](reviderad/vecka-ljust.png) | ![Vecka mörkt](reviderad/vecka-morkt.png) |

- **Veckoremsan** är huvudbudskapet, utan stort tal (B). Den har tre markörer per dag och kcal, där ätna kcal är halvfeta och planerade ljusare med ≈ (D). Förklaringen av punkterna står direkt under. I dag har accentram. Ett tryck på en dag rullar dit.
- Under remsan står tre nyckeltal i normal storlek: kcal per dag, protein per dag och pass klara.
- *Kyl och frys* och *Veckorapport* är piller eftersom de går att trycka på.
- **Har varit**: ihopfällda rader med markörer, kcal och en kort notering (”Restaurang till middag”).
- **Varje dag** har en tonad knapp **+ Lägg till** i rubriken. Tillagningen är en rad med ikon i accentnyans överst i dagen.
- Pilarna för förra och nästa vecka ligger i sidhuvudet.

### 3.5 Handla

| I dag | Reviderat, ljust | Reviderat, mörkt |
|---|---|---|
| ![Handla i dag](fore/handla.png) | ![Handla ljust](reviderad/handla-ljust.png) | ![Handla mörkt](reviderad/handla-morkt.png) |

**Avbockning** (se avsnitt 5):

| Ljust | Mörkt |
|---|---|
| ![Avbockning ljust](reviderad/handla-bockad-ljust.png) | ![Avbockning mörkt](reviderad/handla-bockad-morkt.png) |

- **Sidhuvudet** har en tunn rad med mätare i stället för ett stort tal (B): ”16 av 17 kvar ▬ 1 i korgen”.
- Rubriker per kategori med antal till höger, indragna avdelare och 48 px kryssrutor.
- **Kolla hemma** är vanliga rader i samma form som varorna.
- **I korgen** är en ihopfälld rad längst ner.
- **Lägg till vara** är en sekundär knapp längst ner.

### 3.6 Ett recept

| I dag | Reviderat, ljust | Reviderat, mörkt |
|---|---|---|
| ![Receptet i dag](fore/recept.png) | ![Receptet ljust](reviderad/recept-ljust.png) | ![Receptet mörkt](reviderad/recept-morkt.png) |

**Rullat till stegen:** rubriken stannar kvar och receptnamnet flyttar upp i sidhuvudet.

| Ljust | Mörkt |
|---|---|
| ![Rullat ljust](reviderad/recept-rullad-ljust.png) | ![Rullat mörkt](reviderad/recept-rullad-morkt.png) |

- **Symbol bredvid namnet**, ingen stor bildyta (C).
- Betyg, frysvänlig och tid som status. Taggarna som en rad text.
- **Nyckeltal**: kcal, protein, tid och portioner, ”Per portion · uppskattat”.
- **Inga flikar.** *Ingredienser* (med portionsväljaren) och *Gör så här* följer efter varandra. Rubrikerna stannar kvar under sidhuvudet när man rullar.
- ***Bra att veta*** är hopfällt längst ner: näring, förvaring och anteckningar.
- **Planera** (sekundär) och **Börja laga** (huvudknapp) ligger kvar längst ner. Redigera, Lägg till bild, Duplicera, Spara som min måltid och Arkivera ligger i menyn ⋮, som i första förslaget.

### 3.7 Utveckling → Insikter

| I dag | Reviderat, ljust | Reviderat, mörkt |
|---|---|---|
| ![Insikter i dag](fore/insikter.png) | ![Insikter ljust](reviderad/insikter-ljust.png) | ![Insikter mörkt](reviderad/insikter-morkt.png) |

- **Takt −0,6 kg per vecka** stort. ”✓ I linje med planen” som status och ”Troligen mellan −0,5 och −0,8 kg per vecka” i klartext (E).
- Grafen visar trend, vägningar, förväntat band och den streckade prognosen framåt. Väljaren *4 veckor / 3 månader* ligger i samma kort.
- **Nyckeltal**: förbränning, följsamhet och prognos (”88 kg · troligen vecka 2–4”).
- **Förslaget**: mätare med nu och mål, en mening, *Uppfattat* som huvudknapp och *Därför ›* uppe till höger.
- **Förändringar**: 14 dagar mot 14 dagar före, med förklaring under.
- **Mer** samlar det som sällan behövs i rader med pil: senaste ändringen, milstolpar, underlag, tidigare förslag och *Så räknas detta*. Milstolpar och underlag har alltså flyttat ett steg in jämfört med första förslaget (färre små rader, A och UI 2).

### 3.8 Söndagsgenomgången, steg 1

| I dag | Reviderat, ljust | Reviderat, mörkt |
|---|---|---|
| ![Söndag steg 1 i dag](fore/sondag-1.png) | ![Söndag ljust](reviderad/sondag-1-ljust.png) | ![Söndag mörkt](reviderad/sondag-1-morkt.png) |

- Stegindikatorn har stegens namn, och *Pausa* har 48 px träffyta.
- **Trendvikt söndag** stort, med två statusrader: veckans förändring och läget mot planen.
- **Veckan i siffror**: fyra nyckeltal med etiketter i klartext (”steg per dag, målet nått 2 av 7 dagar”).
- **Mat, snitt per dag**: mätare för energi och protein mot målet, och en mening om underlaget.
- **Vanor**: punkter per dag med förklaring (ja, nej, inte registrerat).
- **Förslaget** med sina svarsknappar.
- **Mer om veckan**: underlag, förändringar och avvikelser som rader med pil.
- **Nästa: Rapport till coachen** är vyns enda huvudknapp.

---

## 4. Med nästan ingen data (vecka 1)

Programmets fjärde dag: fyra vägningar, några måltider och nästan inget planerat. Saknade värden visas som ”–” eller med text om när de kommer, aldrig som 0.

### 4.1 Insikter, vecka 1

| Ljust | Mörkt |
|---|---|
| ![Insikter vecka 1 ljust](reviderad/insikter-tom-ljust.png) | ![Insikter vecka 1 mörkt](reviderad/insikter-tom-morkt.png) |

- **Huvudbudskapet** är när den första insikten kommer: ”Första takten om cirka 10 dagar”, med en mätare för vägningarna (4 av 10). Inget stort tal förrän takten finns.
- Grafen visar de vägningar som finns och säger att trenden kommer.
- **Nyckeltal**: förbränningens startvärde från kroppsuppgifterna (≈, uppskattat). Följsamhet och prognos visas som ”–” med text om när de kommer.
- **Samlas in**: varje insikt med en tunn mätare och ”om cirka …”. Det är samma uppgifter som appen redan räknar fram (`insamling.ts`), men visade i stället för skrivna.

### 4.2 Vecka, vecka 1

| Ljust | Mörkt |
|---|---|
| ![Vecka vecka 1 ljust](reviderad/vecka-tom-ljust.png) | ![Vecka vecka 1 mörkt](reviderad/vecka-tom-morkt.png) |

- Remsan visar okända måltider (streckad ring) och dagar utan plan (streck), med samma förklaring som alltid.
- I stället för nyckeltal står en statusrad: ”Snitt per dag visas när fler dagar är kompletta”.
- Dagar som varit är ihopfällda och säger vad som är okänt (”Lunch okänd”).
- Tomma måltider är rader med ”Inte planerad” och ett plus. Hela tomma dagar i helgen är en rad var med **+ Lägg till**.
- En diskret fotnot pekar på söndagsgenomgången, som kan kopiera en vecka.

---

## 5. Rörelse och återkoppling

Rörelsen använder appens befintliga tokens:
- `--rorelse-kort` 150 ms
- `--rorelse` 220 ms
- `--rorelse-ark` 320 ms
- `--easing`

Med *minska rörelse* på telefonen blir alla tider 0 och glidningar ersätts av en tonad övergång. Det finns redan i `tokens.css`. Data rör sig aldrig för effektens skull.

| Vad | Rörelse | Återkoppling |
|---|---|---|
| **Bottenark öppnas** | Glider upp nerifrån (320 ms) medan slöjan tonas in. | Stängs med ×, tryck på slöjan, svep nedåt eller telefonens bakåtknapp. |
| **Val i + Lägg till** | Arket byter innehåll till bladet (Extra, Alkohol …) med en kort sidledes glidning (220 ms). Inget nytt ark läggs ovanpå. En pil i arkets rubrik går tillbaka till valen. | – |
| **Spara i ett blad** | Arket glider ner. Den nya raden tonas in där den hör hemma och mätaren växer till sitt nya värde (220 ms). | Snackbar längst ner: ”Extra tillagt” med **Ångra** i cirka 5 sekunder. Appen har redan Ångra, och den får samma form överallt. |
| **Avbockning i Handla** | Cirkeln fylls och bocken ritas (150 ms). Raden stryks över och tonas till 60 %. Efter cirka 1 sekund glider den ner till *I korgen* (220 ms), och mätaren i sidhuvudet växer. Den som bockar flera varor i följd ser raderna ligga kvar tills fingret slutat, så att listan inte hoppar under tummen. | Snackbar: ”Kvarg naturell ligger i korgen · Ångra”. Ångra lägger tillbaka varan där den låg. |
| **Tryckläge** | Allt tryckbart får en tonad yta (`--tryck`, 8 %) direkt vid beröring. Knappar krymper till 98 % och fjädrar tillbaka (150 ms, `--easing-fjader`). | – |
| **Ihopfälld dag eller *Bra att veta*** | Fälls ut nedåt (220 ms), och pilen vrids ett halvt varv. | – |
| **Tryck på en dag i veckoremsan** | Sidan rullar mjukt till dagen (220 ms). En dag som varit fälls ut. Dagens kort får accentram en kort stund. | – |
| **Rubriker som stannar kvar** | Rubriken fastnar under sidhuvudet. En tunn linje under den syns först när den fastnat. När den stora rubriken rullats bort flyttar receptnamnet upp i sidhuvudet. | – |
| **Byte av flik i Utveckling** | Den valda markeringen glider till nästa flik (220 ms). Innehållet byts utan glidning. | – |

---

## 6. Övriga vyer efter revideringen

De här vyerna har inga nya skisser i den här omgången. Rättningarna ovan gäller dem så här:

- **Vanor** (svar 4): inget stort tal.
  - Överst ett avsnitt *Den här veckan* med en rad per vana: veckans punkter (mån–sön) och ”3 av 4” till höger.
  - Ett tryck på en vana öppnar en detaljvy med fyraveckorsrutnätet i större format: 4 rader × 7 rutor, en rad per vecka, med veckonummer till vänster.
  - Ja, nej och inte registrerat har olika form, inte bara färg.
- **Inställningar** (B): säkerhetskopian är en vanlig rad först i gruppen *Telefonen och appen*: ”Säkerhetskopia · senast för 4 dagar sedan ›”. Efter 7 dagar utan kopia flyttar den upp överst på sidan som en framhävd rad i varningsfärg (`--varning-yta`) med knappen *Spara nu*. Resten följer första förslaget: grupperade rader med ikon, aktuellt värde och pil.
- **Vikt, Aktivitet och Mått**: stort tal som i första förslaget. Status blir text med ikon i stället för chips (A). Grafer och mätare får den nya formen (UI 6).
- **Söndag steg 3**: inget stort tal (”21 av 21”). I stället en rad med mätare, ”21 av 21 måltider planerade”, som i Handla.
- **Receptlistan**: samma symbol på 40 px som i receptet (C), två nyckeluppgifter per rad.

---

## 7. Det övergripande problemet

Appen fungerar och ser lugn ut, men varje vy har vuxit funktion för funktion. Det syns i fem mönster som går igen överallt:

| Mönster | Exempel |
|---|---|
| **Inget huvudbudskap.** Vyerna börjar med en rubrik och sedan en lista. Bara Idag har ett stort tal. | Insikter börjar med en mening i fetstil. Vanor börjar med en lista. |
| **Meningar där det räcker med tal.** Information skrivs ut som löptext. | ”Alkohol: 15 drycker ≈ 1 870 kcal de senaste 14 dagarna, mot 4 drycker ≈ 520 kcal de 14 dagarna före.” |
| **Allt på samma nivå.** Sällan använda delar (formulär, historik, förklaringar, inställningsknappar) ligger lika synligt som det viktiga. | Mått börjar med formuläret för nytt mått. Receptet slutar med sex knappar. Aktivitet visar åtta veckor i fulltext. |
| **Olika form för samma sak.** Ett nyckeltal ser olika ut i olika flikar. | Takt visas som mening i Insikter, som tabellrad under Siffrorna och som text i söndagsgenomgången. ”Vecka för vecka” är en tabell i Vikt men ett textblock i Aktivitet. |
| **Lösa textknappar.** Små länkar utan tydlig form. | ”+ Extra”, ”+ Alkohol”, ”Markera dag” och ”+ Mellanmål” på varje dag. |

---

## 8. Byggstenarna

> Uppdaterat efter revideringen: **chips** för status ersätts av text med liten ikon (rättning A). Pillerform finns bara för det som går att trycka på. **Huvudbudskap med stort tal** används bara där det finns ett verkligt nyckeltal (rättning B). Rad med pil, avsnitt, mätare, nyckeltalsrad och bottenark gäller som förut, i den form som visas i avsnitt 3.

Varje vy byggs av samma sju delar, i samma ordning. Då ser samma sorts innehåll likadant ut i alla flikar.

| Byggsten | Vad | Används för |
|---|---|---|
| **1. Huvudbudskap** | Tonad yta med en kort etikett, **ett stort tal**, 1–2 chips och vid behov en liten graf. Alltid överst. | Trendvikt, takt, steg, kvar att handla, säkerhetskopia |
| **2. Nyckeltalsrad** | 2–4 tal i en rad med korta etiketter under. Ingen löptext. | Förbränning · följsamhet · prognos. Kcal · protein · tid · portioner. |
| **3. Mätare** | En vågrät stapel: fylld del = känt, randig del = planerat, en markering för målet (streck eller intervall). Neutral datafärg. | Energi och protein i dag och i veckan, steg mot stegmål, underlag |
| **4. Chips** | Små runda etiketter för status och snabbval. Blågrå för data, kontur för fakta, gran för val. | ”I linje med planen”, ”−0,6 kg senaste veckan”, ”Vikt 5 av 7” |
| **5. Avsnitt** | Liten grå rubrik + en tonad grupp med rader. Till höger högst en länk (”Alla veckor ›”). | Alla listor |
| **6. Rad med pil** | Titel, en kort undertext och › . Leder ett steg in till detaljer, historik eller förklaringar. | Tidigare förslag, Så räknas detta, Träningsprogram, Vecka för vecka |
| **7. Bottenark** | Val och formulär öppnas nerifrån i stället för att ligga öppna på sidan. | **+ Lägg till**, nytt mått, ändra mål, receptets meny |

**Ordningen i varje vy:** huvudbudskap → nyckeltal → det som kräver handling (förslag, att göra) → avsnitt → rader med pil till det som sällan behövs.

**Tonen är densamma som i dag:** blågrått för data, aldrig grönt eller rött. ”I linje med planen”, inte ”bra”. ”5 av 7”, inga streaks.

---

## 9. Vy för vy: granskning och första förslaget

> Granskningen av appen i dag gäller fortfarande. Bilderna och förslagen här är **det första förslaget**. Där de skiljer sig från avsnitt 2–6 gäller revideringen.

### 9.1 Idag

| Före | Första förslaget |
|---|---|
| ![Idag före](fore/idag.png) | ![Idag efter](efter/idag.png) |
| ![Idag före registrering, före](fore/idag-fore.png) | ![Idag före registrering, efter](efter/idag-fore.png) |

**Granskning**
- Trendkortet överst är bra och är redan det huvudbudskap som resten av appen saknar.
- Betygsfrågan (”Hur smakade pasta med kalkonfärssås i går?”) står fritt mellan *Att göra* och *Mat i dag*, med fem stora stjärnor. Den tar mycket plats och har en egen form.
- Raden **+ Extra · + Alkohol · Markera dag** ser ut som tre länkar utan knappform och hamnar mitt mellan maten och näringen.
- Näringen är två rader liten grå text (”≈ 420 kcal · ≈ 28 g protein / planerat ≈ 1 280 kcal …”). Det går inte att se hur dagen ligger mot målet utan att räkna.
- Stegmålet är en rad med text (”Stegmål 8 000 per dag”), men gårdagens steg står bara i kortet överst. De två hör ihop men ligger långt ifrån varandra.
- **+ Aktivitet** är en stor knapp längst ner som konkurrerar med **Klar**.
- Före registreringen ligger ”Vikt – Steg i går –” som lös text under knappen.

**Förslag**
- Trendkortet behålls. ”−0,6 kg senaste veckan” blir ett chip.
- **Att göra** samlar allt som väntar på ett tryck, i samma form: frysportionen och betyget (med små stjärnor i raden). En siffra i rubriken (”Att göra · 2”).
- **Mat i dag** får kcal per måltid till höger och en **mätare** för energi och protein: ätet, planerat och målet syns i en blick. Markörerna förklaras under gruppen.
- En tydlig knapp **+ Lägg till** till höger under maten ersätter de tre lösa raderna (se 9.2 och 3.3).
- **Aktivitet** får dagens pass och en mätare för gårdagens steg mot stegmålet. ”+ Pass” blir en liten länk i rubriken.
- Före registreringen ligger huvudhandlingen i samma tonade yta som trendkortet sedan tar, med chips för det som saknas.

### 9.2 Nytt: + Lägg till

| Idag, första förslaget | Vecka, första förslaget |
|---|---|
| ![Lägg till från Idag](efter/idag-lagg-till.png) | ![Lägg till från Vecka](efter/vecka-lagg-till.png) |

Ett bottenark med fyra stora val: **Extra**, **Alkohol**, **Mellanmål** och **Markera dag**. Varje val öppnar samma blad som i dag – inget ändras i hur man registrerar. Under valen syns det som redan lagts till den dagen, så att det går att se och ta bort utan att leta.

Bladen för Extra och Markera dag ser ut så här i dag: [extra-blad](fore/extra-blad.png), [taggblad](fore/taggblad.png).

### 9.3 Vecka

| Före | Första förslaget |
|---|---|
| ![Vecka före](fore/vecka.png) | ![Vecka efter](efter/vecka.png) |

**Granskning**
- Längst upp ligger två länkrader (Veckorapport, Kyl och frys) och två rader liten text med veckans näring, där ”(3 grova uppskattningar)” är svårt att förstå. Det finns ingen överblick över veckan.
- Varje dag har fyra textlänkar (**Markera**, **+ Mellanmål**, **+ Extra**, **+ Alkohol**) och en näringsrad. Sju dagar ger 35 lösa rader text.
- Dagar som har varit tar lika mycket plats som dagar som kommer.
- Punkten efter datumet (◑ ●) för datakvalitet förklaras inte.
- Sidan är över tre skärmar lång.

**Förslag**
- **Huvudbudskap: Veckan i korthet.** En remsa med sju dagar: tre markörer per dag (frukost, lunch, middag) och dagens kcal. I dag har en ram. Bläddra mellan veckor med pilarna i remsan.
- **Nyckeltal:** kcal per dag, protein per dag, pass klara.
- **Chips** för Kyl och frys, Veckorapport och det som ska lagas.
- **Dagar som varit fälls ihop** till en rad var med markörer och kcal. Ett tryck fäller ut.
- **Varje dag har en knapp + Lägg till** i rubriken, i stället för fyra länkar. Mellanmål flyttar in i arket.
- Tillagningen visas som en tonad rad överst i dagen (”Laga · Kycklingtacos i ugn”).
- Kyl och frys ([före](fore/kyl.png)) behåller sin form i den här rundan.

### 9.4 Handla

| Före | Första förslaget |
|---|---|
| ![Handla före](fore/handla.png) | ![Handla efter](efter/handla.png) |

**Granskning**
- Handla fungerar redan bra: stora rader, mängden till höger, tydliga kategorier.
- Under nästan varje vara står receptets namn (”Kycklinggratäng med potatis”). Det fördubblar textmängden och gör listan längre än den behöver vara i butiken.
- Det syns inte hur mycket som är kvar.
- **Lägg till vara** och **Dela lista** ligger längst ner efter *Kolla hemma*, så man måste rulla hela listan för att lägga till något.

**Förslag**
- **Huvudbudskap:** ”16 av 17 varor kvar” med en mätare (i korgen, att kolla hemma).
- Raderna visar bara namn och mängd. Receptet visas bara när en vara kommer från flera rätter (”2 rätter”). Var varorna kommer ifrån kan visas med ett val i menyn ⋮.
- **Kolla hemma** blir chips, som i konceptskissen.
- **Dela** blir en ikon i sidhuvudet. **Lägg till vara** blir en bred knapp som ligger kvar längst ner, nära tummen.
- Antal varor står till höger i varje kategorirubrik.

### 9.5 Recept – listan

| Före | Första förslaget |
|---|---|
| ![Receptlistan före](fore/receptlista.png) | ![Receptlistan efter](efter/receptlista.png) |

**Granskning**
- Listan är redan tydlig. Det som stör är små inkonsekvenser: tre nyckeluppgifter per rad (kcal, protein, tid), hjärta och stjärnor staplade till höger, och långa tider som bryts på två rader (”1 tim 30 min”).
- Sorteringen ”Namn A–Ö” svävar fritt till höger utan rubrik.

**Förslag**
- Två nyckeluppgifter per rad, som `DESIGNPRINCIPER.md` säger: tid (med klocka) och protein. Hjärta och betyg på samma rad, efter.
- Listan får en avsnittsrubrik ”Alla recept” med sorteringen som länk till höger.
- Sök och filter är oförändrade.

### 9.6 Recept – ett recept

| Före | Första förslaget | Menyn ⋮ |
|---|---|---|
| ![Receptet före](fore/recept.png) | ![Receptet efter](efter/recept.png) | ![Receptets meny](efter/recept-meny.png) |

**Granskning**
- Toppen är tät: symbol, namn, sex taggar, hjärta, fem stora stjärnor, tid, tillagningssätt och beskrivning – innan näringen.
- Fiber står ensam under näringsrutan.
- Allt ligger efter varandra: ingredienser, instruktioner och *Bra att veta*. Sidan är tre skärmar lång.
- Längst ner ligger **sex knappar** (Planera, Redigera, Lägg till bild, Duplicera, Spara som min måltid, Arkivera) med lika stor vikt.

**Förslag**
- Bild eller symbol överst, sedan namn, betyg och högst tre taggar (+3).
- **Nyckeltalsrad:** kcal, protein, tid, portioner – ”Per portion · uppskattat”. Fiber, kolhydrater och fett ligger under *Bra att veta*.
- **Flikar:** Ingredienser · Gör så här · Bra att veta. Portionsväljaren ligger i ingrediensfliken.
- **Två handlingar ligger fast längst ner:** Planera och Börja laga. De fem andra flyttar till menyn ⋮ uppe till höger.

### 9.7 Utveckling – gemensam form

Alla fem flikar får samma ordning: **huvudbudskap med stort tal → nyckeltalsrad → det som kräver handling → avsnitt → rader med pil till historik och förklaringar.** Flikarna får samma sidhuvud med programmets namn och vecka.

### 9.8 Utveckling → Insikter

| Före | Första förslaget |
|---|---|
| ![Insikter före](fore/insikter.png) | ![Insikter efter](efter/insikter.png) |

**Granskning** – den vy som mest känns som en vägg av text:
- **Huvudbudskapet är en mening** (”Du går ner i en takt av −0,6 kg/vecka (−0,8 till −0,5), i linje med planen.”). Det viktigaste talet är gömt mitt i meningen.
- **Samma tal står på tre ställen:** takten i meningen, i grafens etikett och under *Siffrorna*. Förbränningen står både i tabellen och i en fotnot under.
- **Observationerna är fem meningar** med två tal och två perioder vardera. Jämförelsen kräver att man läser och räknar.
- **Uppföljningen av ändringen** och **Tidigare förslag** säger samma sak två gånger, på olika ställen och i olika form (den sista som en trång tabell).
- **Prognosen** är en ensam rad text med en fotnot.
- **Milstolpar** är långa rader med datum under, i en egen form.
- **Datakvaliteten** är en grå fotnot (”Senaste 21 dagarna: 17 vägningar, 16 kompletta dagar.”) som lätt missas.
- **Så räknas detta** ligger sist som en rubrik utan pil.
- Tidsväljaren **4 v | 3 mån** har en annan form än den i Vikt (**4 v | 3 mån | 1 år | Allt**).
- Över tre skärmar lång, nästan bara text.

**Förslag**
- **Huvudbudskap: Takt −0,6 kg/vecka** som stort tal, med chips för ”I linje med planen” och intervallet. Grafen med förväntat band ligger i samma yta, med förklaringen direkt under.
- **Nyckeltalsrad:** förbränning, följsamhet och prognos. Mer om varje tal ett tryck bort.
- **Förslaget** visas med en mätare (nu, förut, mål) och en rad text. ”Därför ›” öppnar underlaget.
- **Förändringar** blir rader med ikon, ”förut → nu” och två små staplar. Fem rader i stället för fem meningar.
- **Senaste ändringen** blir en rad: ”Energimål −150 kcal · takt −0,3 → −0,6 kg/v ›”.
- **Milstolpar** blir chips i en rad som går att svepa.
- **Underlag** blir två mätare (vägningar, kompletta dagar).
- **Tidigare förslag** och **Så räknas detta** blir rader med pil längst ner.
- Resultat: läget, grafen, nyckeltalen och förslaget ryms på första skärmen, och sidan blir nästan en tredjedel kortare.

### 9.9 Utveckling → Vikt

| Före | Första förslaget |
|---|---|
| ![Vikt före](fore/vikt.png) | ![Vikt efter](efter/vikt.png) |

**Granskning**
- Grafen är bra. Men trendvikten, som är huvudsaken, står först i en tabell under grafen, lika stor som övriga rader.
- *Vecka för vecka* blandar vikt och steg i samma cell, med antal dagar inom parentes och en förklaring längst ner (”Inom parentes: antal dagar med värde”).

**Förslag**
- **Huvudbudskap:** trendvikten stort, med chips för senaste veckan och sedan start. Tidsväljaren och grafen ligger i samma yta. Markerade dagar syns i grafen.
- **Nyckeltalsrad:** 7-dagarsmedel (med antal vägningar), i morse och målvikt.
- **Vecka för vecka** blir en riktig tabell med kolumner: medel, ändring och vägningar (”5 av 7”). Steg flyttar till Aktivitet, där de hör hemma.

### 9.10 Utveckling → Aktivitet

| Före | Första förslaget |
|---|---|
| ![Aktivitet före](fore/aktivitet.png) | ![Aktivitet efter](efter/aktivitet.png) |

**Granskning**
- Inget stort tal – vyn börjar med en graf utan värden.
- *Vecka för vecka* är **åtta textblock** med tre rader var (”Steg: 5 240 per dag, 3 av 3 dagar · målet nått 1 av 3 / 3 pass · 105 min · 2 planerade / Promenad 2 (8,6 km) …”). Det är den längsta texten i appen.
- Stegmålet står som en lös rad mellan grafen och förslaget.

**Förslag**
- **Huvudbudskap:** veckans stegsnitt stort, chips för mål och hur många dagar det nåtts, staplarna med veckan markerad.
- **Nyckeltalsrad:** pass den här veckan, minuter, senaste simdistans.
- **Fysiska tester** med en liten kurva och ”9 → 14 → 17” per test.
- **Vecka för vecka, Träningsprogram och Stegmål** blir rader med pil. Innehållet finns kvar, ett tryck in.

### 9.11 Utveckling → Vanor

| Före | Första förslaget |
|---|---|
| ![Vanor före](fore/vanor.png) | ![Vanor efter](efter/vanor.png) |

**Granskning**
- *Den här veckan* är bra.
- *Veckorna bakåt* är **fyra listor med fem rader var** – tjugo rader med samma form. Det går inte att se mönster över tid.

**Förslag**
- **Huvudbudskap:** de senaste fyra veckorna sammanfattade (registrerade dagar och dagar utan svar).
- **En rad per vana:** veckans punkter och ”3 av 3” som i dag, plus en remsa med 28 små rutor för de senaste fyra veckorna. Ja, nej och inte registrerat har olika form, inte bara färg.
- Hela historiken vecka för vecka finns ett tryck bort.

### 9.12 Utveckling → Mått

| Före | Första förslaget |
|---|---|
| ![Mått före](fore/matt.png) | ![Mått efter](efter/matt.png) |

**Granskning**
- Vyn börjar med **formuläret** för ett nytt mått, som används varannan vecka. Det man vill se – hur midjan utvecklas – ligger under.

**Förslag**
- **Huvudbudskap:** senaste midjemåttet, chips för förändringen och en liten kurva.
- **Alla mått** som rader med senaste värdet och förändringen sedan start.
- **Nytt mått** blir en knapp som öppnar formuläret i ett bottenark.

### 9.13 Söndagsgenomgången

| Steg 1 före | Steg 1, första förslaget |
|---|---|
| ![Steg 1 före](fore/sondag-1.png) | ![Steg 1 efter](efter/sondag-1.png) |

| Steg 3 före | Steg 3, första förslaget |
|---|---|
| ![Steg 3 före](fore/sondag-3.png) | ![Steg 3 efter](efter/sondag-3.png) |

Övriga steg i dag: [steg 2](fore/sondag-2.png), [steg 4](fore/sondag-4.png), [steg 5](fore/sondag-5.png). De är redan korta och följer samma form.

**Granskning**
- Steg 1 är **en lång tabell** med 17 rader i samma storlek, följd av en grå textrad om datakvalitet och en upprepning av Insikter.
- Energi och protein står som en mening (”Snitt 2 210 kcal/dag · över målet, 112 g protein · under målet – räknat på 6 av 7 dagar …”). Läget mot målet syns inte.
- Vanorna står som ”4 av 5 registrerade dagar” i tabellen, inte med punkterna som används i Vanor.
- Stegindikatorn visar bara streck – stegens namn står bara i rubriken.
- **Nästa** ligger längst ner, efter tre skärmar.
- Steg 3 har tre tal på tre rader och valen som en vanlig lista.

**Förslag**
- **Stegindikatorn** får stegens namn under strecken och ”Steg 1 av 5” uppe till höger.
- **Huvudbudskap:** trendvikten på söndagen med chips för veckans förändring och läget mot planen.
- **Veckan i siffror:** fyra nyckeltal i ett rutnät (veckomedel, steg, pass, alkohol).
- **Mat:** mätare för energi och protein mot målet.
- **Vanor:** samma punkter som i Vanor.
- **Förslaget** med sina svarsknappar, och **underlaget** som chips.
- Förändringar och avvikelser ett tryck in.
- **Nästa** heter vad som kommer (”Nästa: Rapport till coachen”).
- **Steg 3:** huvudbudskapet ”21 av 21 måltider redan planerade” och de tre sätten att börja som stora val.

### 9.14 Inställningar

| Före | Första förslaget |
|---|---|
| ![Inställningar före](fore/installningar.png) | ![Inställningar efter](efter/installningar.png) |
| ![Mål före](fore/installningar-mal.png) | ![Mål efter](efter/installningar-mal.png) |

Ändra ett mål (första förslaget): ![Ark för ett mål](efter/installningar-mal-ark.png)

**Granskning**
- Huvudsidan blandar tre former: länkrader (Mål, Mat, Inköp), sju kryssrutor direkt på sidan (Morgonregistrering), och **sex stora knappar** (Spara säkerhetskopia, Återställ, Importera, Kopiera instruktion, Exportera recept, Exportera historik). Allt har samma vikt.
- Varningen om rensad webbplatsdata och lagringsstatus ligger långt ner.
- **Mål** är ett långt formulär med **fyra separata Spara-knappar** och förklarande text mellan fälten. Det är svårt att se vilka målen *är*, eftersom de står i redigerbara fält.
- Övriga undersidor: [Mat](fore/installningar-mat.png), [Inköp](fore/installningar-inkop.png).

**Förslag**
- **Huvudbudskap:** säkerhetskopian – hur länge sedan, och knappen för att spara.
- Resten blir **grupperade rader med ikon, undertext med aktuellt värde och pil**: Plan och mål · Registrering och insikter · Import och export · Telefonen och appen. Morgonregistreringens kryssrutor och knapparna för import och export flyttar ett steg in.
- Lagring får ett diskret chip ”Åtgärda” när beständig lagring är av.
- **Mål** visar målen som rader med värdet till höger. Ett tryck öppnar ett bottenark med fälten och en Spara-knapp. Förklaringen står en gång, under gruppen.
- Mat och Inköp följer samma mönster i nästa steg.

---

## 10. Vad som inte ändras

- **Inga funktioner läggs till eller tas bort.** Allt som finns i dag finns kvar, ibland ett tryck längre in (se tabellen nedan).
- Färger, typsnitt, ikoner, menyn och tonen från designfasen.
- Datamodell, beräkningar, import och export.
- Kokläget, morgonregistreringen och bladen för måltider, extra och markerade dagar ([före](fore/koklage.png), [registrering](fore/registrering.png), [måltid](fore/maltidsblad.png)).

**Det som flyttar ett steg in**

| Vy | Flyttar till |
|---|---|
| Idag | + Extra, + Alkohol, Markera dag → arket **+ Lägg till** |
| Vecka | Markera, + Mellanmål, + Extra, + Alkohol → arket **+ Lägg till**. Dagar som varit fälls ihop. |
| Handla | Receptnamn under varje vara → val i menyn ⋮. Dela → ikon i sidhuvudet. I korgen → ihopfälld rad. |
| Recept | Redigera, Lägg till bild, Duplicera, Spara som min måltid, Arkivera → menyn ⋮. Bra att veta → hopfällt längst ner (revideringen, inga flikar). |
| Insikter | Tidigare förslag, Så räknas detta, milstolpar, underlag, senaste ändringen → rader med pil under *Mer* |
| Aktivitet | Vecka för vecka, Träningsprogram, Stegmål → rader med pil |
| Vanor | Fyraveckorsrutnätet → detaljvyn för varje vana |
| Mått | Formuläret → bottenark |
| Söndag, steg 1 | Förändringar, avvikelser och kommentarer → rader med pil |
| Inställningar | Morgonregistrering, import och export, lagring → egna undersidor. Varje mål → bottenark. |

**Nya sammanfattningar.** Några huvudbudskap och mätare visar tal som räknas fram ur befintlig data men inte visas i dag: veckans kcal per dag och pass i Vecka, ”16 av 17 varor kvar” i Handla, de fyra veckorna i Vanor, energi och protein mot målet som mätare. De skrivs som rena funktioner med tester när förslaget byggs. Inget av dem är en ny värdering.

---

## 11. Öppna frågor

1. **Tokenändringarna i 2.4.** Är den mörkare bakgrunden och de nästan vita korten rätt nivå, eller ska steget vara mindre? Ändringen påverkar hela appen, även vyer som inte skissats.
2. **Planerade kcal i veckoremsan.** ”≈1 730” får precis plats i sju kolumner. Räcker det, eller ska remsan visa kcal bara för dagar som varit och i dag?
3. **Avbockning i Handla.** Ska en avbockad vara glida ner till *I korgen* efter en sekund (som i skissen), eller ligga kvar överstruken på sin plats tills listan öppnas nästa gång?
4. **Inställningar efter 7 dagar.** Är 7 dagar rätt gräns för att framhäva säkerhetskopian? Söndagsgenomgången påminner redan i steg 5.

**Byggordning (godkänd):** (a) byggstenarna som komponenter och tokenändringarna, (b) Insikter och söndagsgenomgången, (c) Idag och Vecka med + Lägg till, (d) Recept och Handla, (e) Vikt, Aktivitet, Vanor och Mått, (f) Inställningar. Mörkt läge och läget med nästan ingen data kontrolleras i varje steg.

---

## 12. Skapa om bilderna

Koden finns i `skisskod/`. Den behöver paketet `@material-symbols/svg-400` i en egen mapp och Playwright.

**Reviderade skisser** (ljust och mörkt):

```bash
SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/reviderad.mjs
```

- `reviderad-komponenter.mjs` – tokenförslagen, stilmallen, byggstenarna och graferna i den reviderade formen
- `reviderad.mjs` – varje vy och bildtagningen i ljust och mörkt läge

**Första förslaget:**

```bash
SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/skisser.mjs docs/design/runda2/efter
```

- `komponenter.mjs` och `skisser.mjs`

**PDF:en** skapas med `SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/dokument.mjs` (kräver paketet `marked`). Den läser README och bilderna, så den ska skapas om när de ändras.

**Före:** tas från den riktiga appen (`npm run dev`) med ett skript som först fyller appen med den påhittade datan. Skriptet ligger utanför repot. Alla bilder är komprimerade till 128 färger för att hålla nere storleken.

---

## Byggt (version 0.8.0)

Rundan är byggd enligt avsnitt 2–6 och svaren och rättningarna ovan. Skärmdumpar av den byggda appen ligger i [`byggt/`](byggt/), i ljust och mörkt läge (`-ljust`, `-morkt`) och för de viktigaste vyerna även med nästan ingen data (`-vecka1`). Datan är påhittad.

| Ljust | Mörkt |
|---|---|
| ![Idag](byggt/idag-ljust.png) | ![Idag](byggt/idag-morkt.png) |
| ![Vecka](byggt/vecka-ljust.png) | ![Vecka](byggt/vecka-morkt.png) |
| ![Handla](byggt/handla-ljust.png) | ![Handla](byggt/handla-morkt.png) |
| ![Recept](byggt/recept-ljust.png) | ![Recept](byggt/recept-morkt.png) |
| ![Insikter](byggt/insikter-ljust.png) | ![Insikter](byggt/insikter-morkt.png) |

Byggstenarna och reglerna för nya funktioner står i [`docs/DESIGNPRINCIPER.md`](../../DESIGNPRINCIPER.md), avsnitt 11.
