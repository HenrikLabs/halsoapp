# Koncept

> Fas 1. Namn, design, navigation och de fyra huvudflödena. Skisserna är textskisser – de visar innehåll och ordning, inte exakt utseende. Alla siffror i skisserna är påhittade.

## 1. Namn: Stadig

**Stadig** – stadig takt, stadig vikt, stadiga vanor. Fungerar lika bra vid viktnedgång som vid viktstabilitet och träning. Lugnt och vuxet, inte låst till bantning. (Alternativen var Rytm och Kurs.)

Det tekniska namnet i koden och importformatet är `halsoapp` oavsett vilket namn som visas, så namnet kan ändras utan att något går sönder.

## 2. Designriktning

**Känsla:** lugn, saklig, genomarbetad. Mer som en bra anteckningsbok än som en instrumentpanel.

Vald riktning: **A – Nordiskt lugn med Inter** (se `docs/design/README.md` och `docs/BESLUT.md`), vidareutvecklad i **designrunda 4** (`docs/design/runda4/`): samma lugn och färgregler, men Bricolage Grotesque för rubriker och stora tal, rutor i ett rutnät, 28 px rundning och en mjuk skugga i ljust läge. Del 1 (grunden och datavyerna) är byggd i version 0.10.0, del 2 (matvyerna) återstår. Färger, typskala, avstånd och rörelse finns som variabler i `src/stil/tokens.css`.

- **Typografi bär designen.** Bricolage Grotesque för sidrubriker, avsnitt och stora tal, Inter för allt annat. Båda följer med appen (ingen hämtning från nätet). Tydlig hierarki: ett stort tal (t.ex. trendvikten), små rubriker i dämpad grå, brödtext i normalstorlek. Siffror med fast bredd (`tabular-nums`) i listor och grafer.
- **Ytor och rutor.** Rader som hör ihop ligger på en ljus yta med 28 px rundning. Tal som hör ihop står i rutor i ett rutnät, två i bredd (en vid stor text). En mjuk skugga i ljust läge, ingen i mörkt. Högst en yta per avsnitt, inget kort i kort.
- **En accentfärg.** Gran-grön för knappar, vald flik och länkar. Data (trendlinje, vägningar) i blågrått – aldrig grönt eller rött, så att färgen inte betyder ”bra” eller ”dåligt”. Bärnsten bara för saker som verkligen behöver uppmärksamhet. Rött bara för fel.
- **Ikoner:** Material Symbols Rounded, följer med appen. Kontur som standard, fylld för vald flik.
- **Ljust och mörkt läge** följer telefonen. Varm off-white respektive nästan svart bakgrund. Inget eget temaval.
- **Tumvänligt.** Primära knappar längst ner, träffytor minst 48 × 48 px, inga viktiga knappar i övre hörnen (utom inställningar).
- **Tonläge:** kort och sakligt. ”5 av 7 dagar”, inte ”Grymt jobbat! 🔥”. Inga utropstecken, inga streaks, inga skuldkänslor.
- **Samma byggstenar överallt** (designrunda 2 och 4): huvudbudskap med ett stort tal där det finns ett verkligt nyckeltal, rutnät med rutor, mätare (vågrät och rund), avsnitt, rader med pil och bottenark. Status är text med ikon, pillerform bara för det som går att trycka på, högst en fylld knapp per vy. Reglerna står i `docs/DESIGNPRINCIPER.md`, avsnitt 11.

**Värdestatus syns alltid**

| Status | Visas som |
|---|---|
| Uppmätt | Vanlig text, fylld punkt i grafer |
| Uppskattat | `≈` före talet |
| Planerat | Nedtonad text, ofylld punkt (ring) |
| Prognos | Streckad linje, bara på begäran och aldrig på Idag |
| Saknas | `–` och ordet ”saknas” där det spelar roll. ”Saknar näring” i dämpad grå. |

**Markörer för måltider** (Vecka, Idag, Kyl och frys)

| Markör | Betyder |
|---|---|
| ● fylld punkt | Äten |
| ○ ring | Planerad |
| ◌ streckad ring | Okänd |
| – streck | Inget planerat (eller åts inte) |

## 3. Navigation

Bottenmeny med fem flikar. Inställningar via kugghjulet uppe till höger på Idag.

| Flik | Svarar på | Innehåll |
|---|---|---|
| **Idag** | Vad ska jag göra och äta i dag? | Registrering, påminnelser, dagens mat och aktivitet, kort trend. På söndagar: söndagsgenomgången. |
| **Vecka** | Hur ser veckan ut? | Måndag–söndag med måltider och pass per dag. Kyl och frys. Planera, kopiera vecka, importera veckomeny. Näring per dag och vecka. |
| **Handla** | Vad behöver jag köpa? | Inköpslistan, sorterad i butikens ordning. Fungerar offline. |
| **Recept** | Vad kan jag laga? | Sök, filter, favoriter. Detaljvy, portionsskalning, kokläge. Nytt recept och import. |
| **Utveckling** | Hur går det? | Flikar högst upp: *Insikter · Vikt · Aktivitet · Vanor · Mått*. |

**Inställningar (kugghjulet):** grupperade rader med ikon, aktuellt värde och pil.

| Grupp | Rader (undersida eller bottenark) |
|---|---|
| Plan och mål | Mål (varje mål en rad med eget bottenark), Mat, Inköp |
| Registrering och data | Morgonregistrering, Import och export (import, AI-instruktion, export av recept och historik) |
| Telefonen och appen | Säkerhetskopia (spara och återställ), Lagring, Om appen (version, uppdatering, Vad är nytt) |

Efter 7 dagar utan säkerhetskopia flyttar raden upp överst i varningsfärg med knappen **Spara nu**.

### Var träning och vanor hamnar

Träning och vanor har ingen egen flik. De finns där de behövs i vardagen, och följs upp på ett ställe.

**Träning**

| Var | Vad |
|---|---|
| Idag | Dagens planerade pass med knappen **Klar** (ett tryck). **+ Pass** i rubriken och **+ Lägg till → Aktivitet** för ett oplanerat pass. Gårdagens steg med mätare mot stegmålet. |
| Registreringen | ”Blev passet av i går?” om gårdagens pass inte redan är markerat. Gårdagens steg. |
| Vecka | Planerade pass ligger på sina dagar. Träningsprogrammet lägger ut dem automatiskt. Flytta eller ta bort. |
| Utveckling → Aktivitet | Veckans stegsnitt som stort tal med staplar per vecka, pass och minuter, förslag, fysiska tester. Vecka för vecka, träningsprogrammet och stegmålet ligger som rader med pil. Här godkänns förslag om stegmål och progression, ett i taget. |

**Vanor**

| Var | Vad |
|---|---|
| Registreringen | Varje aktiv vana är en ja/nej-fråga om i går (”Alkoholfri dag?”). Ett tryck per vana. |
| Idag | Visas inte – Idag ska vara lätt. |
| Utveckling → Vanor | En rad per vana med veckans punkter och ”3 av 4”. Ett tryck öppnar vanan med fyra veckor som rutnät. Lägg till, ändra eller avsluta vanor (högst 5 aktiva). |

## 4. Idag-vyn

En vanlig vardag, efter morgonregistreringen (designrunda 4):

```
Onsdag 9 december              ⚙
Vecka 50 · Exempelprogram, v 6
--------------------------------
▪ TRENDVIKT                  >
84,7 kg            (60 px)
↘ −0,2 kg senaste veckan
 · ·· ·  · · ·· ·  ─
✓ I morse 84,6 kg · steg i går 7 420
--------------------------------
[▣ Laga kycklinggratäng i dag  >]
[❄ Ta fram chili ur frysen     >]
--------------------------------
┌ ENERGI ──────┐ ┌ STEG I GÅR ──┐
│  ( ≈ 410 )   │ │ 7 420        │
│  kcal ätet   │ │ mål 8 000    │
│ mål 1 850–   │ │ ▬▬▬▬▬▬▬|▫    │
│ Protein ≈ 24 g│ │ Snitt 7 dagar│
│ ▬▬//// |  |  │ │ 6 600        │
└──────────────┘ └──────────────┘
┌ NÄSTA MÅLTID ┐ ┌ PASS I DAG + ┐
│ Lunch        │ │ Kroppsvikt A │
│ Matsal       │ │ 25 min       │
│ ○ ≈ 700 kcal │ │ [ ✓ Klar ]   │
└──────────────┘ └──────────────┘
--------------------------------
ATT GÖRA
Hur var gårdagens middag? ☆☆☆☆☆
--------------------------------
MAT I DAG                 Vecka >
Frukost ● Standardfrukost   410
Lunch   ○ Matsal, normal   ≈ 700
Middag  ○ Kycklinggratäng  ≈ 500
● ätet ○ planerat    [ + Lägg till ]
--------------------------------
Idag Vecka Handla Recept Utv
```

Ordningen uppifrån:
1. Söndagskortet (bara på söndagar): `Söndagsgenomgång · steg 0 av 5 [ Starta ]`.
2. **Översta rutan i full bredd.** Före registreringen: ”God morgon”, det som saknas som status (”Vikt i dag saknas”), en dämpad rad ”Senaste trendvikt 84,7 kg i går” och vyns enda fyllda knapp **Registrera morgonen**. Efter: trendvikten i 60 px, förändringen senaste veckan, en liten graf och morgonens värden med en bock. Tryck på raden för att ändra.
3. **Att göra med tid**, direkt under: påminnelserna från planen (ta fram ur frysen, laga, ät eller frys). Ett kort med rader, utan rubrik.
4. **Rutnätet:** *Energi* (rundmätaren med kcal i mitten och målintervallet; proteinet under med lika stort tal och en tunn mätare), *Steg i går* (mål, mätare, snitt 7 dagar), *Nästa måltid* (första planerade måltiden som inte är äten; tryck öppnar måltiden) och *Pass i dag* (**Klar** som sekundär knapp, plus för att lägga till pass).
5. **Att göra** utan tid: betygsfrågan.
6. Stegförslaget, om det finns, som neutral förslagsruta med **Höj** som sekundär knapp.
7. *Mat i dag*: måltiderna, extra, förklaringen och en tonad **+ Lägg till** som öppnar arket med Extra, Alkohol, Mellanmål, Aktivitet, Laga och Markera dag.
8. Säkerhetskopiaraden.

- Rutnätet ersätter mätarna i *Mat i dag* och avsnittet *Aktivitet* (designrunda 4), så att inget visas två gånger.
- Saknat visas som ”–” med ”saknas”, ”inget ätet” eller ”Inget pass i dag”, aldrig 0.
- Ett tryck på en måltid öppnar receptet (och därifrån kokläget) eller låter dig byta måltid.
- Avståndet till viktmålet visas inte här, bara i Utveckling.

**Receptlistan (designrunda 4, byggd i version 0.11.0)**, uppifrån och ned:
1. Sökfältet och knappen **Filter**.
2. Fyra genvägar: Snabbt, Proteinrikt, Meal prep och Helgmat. De slår bara på befintliga filter, som sedan syns som chips med ×.
3. Favoriter som högst två bildkort, sedan **Visa alla favoriter**.
4. Kategorier som cirklar i fyra kolumner, bara de som har recept.
5. Alla recept som rader: `≈ kcal · ≈ protein · tid · ★ betyg`.

Med sökning eller filter visas bara träffarna. Filterarket har de vanligaste filtren synliga. Taggarna ligger i ett eget ark och resten under det hopfällda **Mer**.

**Receptet:**
- Fotot i 4:3, eller ett lägre sidhuvud med kategorins illustration.
- Namnet, och under det källan med **Originalet ↗**.
- Betyg, Frysvänlig och tid.
- Nyckeltalen, ingredienserna och stegen.
- **Bra att veta**: kategori, taggar, provlagat, anpassat, näring och förvaring.
- **Planera** och **Börja laga** i en knapprad längst ner som alltid syns.

## 5. De fyra huvudflödena

Antal tryck räknas från att appen är öppen. Att skriva ett tal räknas inte som tryck.

### 5.1 Morgonen – mål: under 20 sekunder

Registreringen öppnas som ett blad nerifrån:

```
REGISTRERA                   ✕
I MORSE · mån 11 jan
Vikt         [ 80,2     ] kg
I GÅR · sön 10 jan
Steg         [ 6500     ]
Följde du kostplanen?
 [ Ja ]  [ Delvis ]  [ Nej ]
Alkoholfri dag?  [ Ja ] [ Nej ]
+ Sömn, energi, hunger m.m.
               [   Spara   ]
```

| Steg | Tryck |
|---|---|
| 1. Tryck **Registrera morgonen** – vikt-fältet är markerat och siffertangentbordet öppet | 1 |
| 2. Skriv vikten, tryck **Nästa** på tangentbordet | 1 |
| 3. Skriv gårdagens steg | 0 |
| 4. Tryck **Spara** | 1 |
| **Minsta registrering** | **3 tryck** |
| + följsamhet (Ja) och två vanor | +3 |
| **Vanlig registrering** | **6 tryck, ca 15 s** |

- *I morse* sparas på dagens datum (vikt, sömn). *I går* sparas på gårdagens datum (steg, följsamhet, vanor, energi, hunger, kommentar).
- **Ja** på kostplanen bekräftar gårdagens planerade måltider. **Delvis** öppnar gårdagens måltider för justering.
- Tomma fält sparas som *okänt*, aldrig som noll.
- Efter sparande: tillbaka till Idag med ”Ångra” i några sekunder.

### 5.2 Söndagen – mål: cirka 10 minuter

Fem steg med en förloppsrad. Flödet kan pausas – Idag visar då ”Fortsätt (steg 3 av 5)”.

| Steg | Innehåll | Tryck |
|---|---|---|
| 1. Veckan som gått | Trend och veckomedel, aktivitet, vanor ”X av 7”, måltider, datakvalitet (”vikt 6 av 7 dagar”). | 1 (Nästa) |
| 2. Rapport till coachen | Förhandsvisning. Valfria fält: reflektion, frågor. **Dela** öppnar Androids delningsmeny. | 3–4 |
| 3. Planera nästa vecka | Välj start: **Kopiera förra veckan**, **Importera från coachen** (klistra in svaret) eller **Planera själv**. Justera. Se 5.5. | 10–25 |
| 4. Inköpslista | Markera det som finns hemma. Lägg till egna varor. | 3–10 |
| 5. Säkerhetskopia | **Spara säkerhetskopia** → delningsmenyn → t.ex. Google Drive. | 3 |
| **Totalt** | | **ca 20–45 tryck** |

Rapporten kommer före planeringen så att coachens svar kan importeras samma kväll (se `BESLUT.md`).

### 5.3 I butiken – mål: en hand, offline

```
HANDLA · 11–17 jan     ⇪  ⋮
16 av 17 kvar ▬▬──── 1 i korgen
------------------------------
FRUKT OCH GRÖNT
○ Gul lök              2 st
○ Potatis            800 g
○ Broccoli           150 g
KÖTT OCH CHARK
○ Kycklingfilé       600 g
MEJERI OCH ÄGG
○ Matlagningsgrädde   2 dl
○ Mjölk (varje vecka)  1 l
------------------------------
KOLLA HEMMA
○ Salt  ○ Svartpeppar  ○ Olja
------------------------------
[🧺 I korgen · Kaffe      1 ˅]
               [+ Lägg till vara]
```

| Steg | Tryck |
|---|---|
| 1. Fliken **Handla** | 1 |
| 2. Tryck på en vara – bocken syns och varan glider ner till *I korgen* | 1 per vara |
| 3. Ångra: **Ångra** i raden längst ner, eller tryck på varan i *I korgen* | 1 |
| Lägg till vara: **+ Lägg till vara** (syns alltid nere till höger), skriv, **Lägg till** | 2 |

- Stora rader över hela bredden, så att de går att träffa med tummen medan andra handen håller korgen.
- Ordningen på kategorierna följer butiken och ändras i inställningarna (dra och släpp). En vara som flyttas till en annan kategori minns sin nya plats.
- Inkompatibla enheter visas var för sig: `Kycklingfilé 2 st + 150 g`.
- Under en vara står ”2 rätter” när den behövs till flera. Rätternas namn visas när man väljer det i menyn ⋮.

### 5.4 Vid spisen – mål: stor text, ett steg i taget

| Steg | Tryck |
|---|---|
| 1. Idag → tryck på middagen | 1 |
| 2. Receptet visas med tillagningens antal portioner. Tryck **Börja laga** | 1 |
| 3. Ett steg per skärm, stor text, stegets ingredienser under. Tryck på högra halvan för nästa steg | 1 per steg |
| 4. Sista steget: **Klar – lagad** | 1 |

- Skärmen hålls tänd så länge kokläget är öppet.
- Receptet: symbol och namn, status (betyg, frysvänlig, tid), nyckeltal per portion, ingredienser och steg med rubriker som stannar kvar, *Bra att veta* hopfällt. **Planera** och **Börja laga** ligger fast längst ner, övriga handlingar i menyn ⋮.
- **Klar – lagad** markerar tillagningen som lagad och lägger portionerna i kyl och frys enligt planen.

### 5.5 Två andra viktiga flöden

**Planera en tillagning** (Vecka → **+ Planera** → **Laga ett recept**)

Knappen **+ Planera** har text och finns kvar i den lilla rubriken som visas när man rullar ner i veckan.

1. Välj recept (sök eller favoriter) – 1–2 tryck
2. Välj dag – 1 tryck
3. Antal portioner, förval från receptet – 0–2 tryck
4. Appen föreslår fördelning: *middag sön, mån, tis + 1 i frysen*. **Godkänn** eller justera – 1 tryck

Ungefär **5 tryck**. Ingredienserna hamnar på inköpslistan en gång, oavsett hur många måltider portionerna fördelas på.

**Importera recept från coachen** (Recept → **+** → **Klistra in**)

1. Tryck i fältet, håll inne, **Klistra in** – 2 tryck
2. **Granska** – 1 tryck. Förhandsgranskningen visar nya, ändrade, dubbletter och näring som avviker
3. **Importera** – 1 tryck

Ungefär **5 tryck**, oavsett antal recept.
