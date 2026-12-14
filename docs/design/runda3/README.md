# Designrunda 3: visuell identitet

> **Skisser, underlag för ditt val.** Inget i appen är ändrat. Strukturen från runda 2 ligger fast: samma vyer, samma ordning, samma byggstenar och samma funktioner. Bara utseendet skiljer sig.
> All data i bilderna är påhittad (samma som i runda 2). Matbilderna i riktning C är ritade platshållare, inga foton.
>
> **Allt i en fil:** [`designrunda-3.pdf`](designrunda-3.pdf) har hela texten och riktningarna sida vid sida, vy för vy.

## Innehåll

1. [Problemet och vad som är lika i alla tre](#1-problemet-och-vad-som-är-lika-i-alla-tre)
2. [Sida vid sida, vy för vy](#2-sida-vid-sida-vy-för-vy)
3. [A. Levande färgspråk](#3-a-levande-färgspråk)
4. [B. Bento och karaktär](#4-b-bento-och-karaktär)
5. [C. Matglädje](#5-c-matglädje)
6. [Gemensamt: ikonvikt, rörelse, tryck och vibration](#6-gemensamt-ikonvikt-rörelse-tryck-och-vibration)
7. [Kontrast](#7-kontrast)
8. [Jämförelse och rekommendation](#8-jämförelse-och-rekommendation)
9. [Öppna frågor](#9-öppna-frågor)
10. [Skapa om bilderna](#10-skapa-om-bilderna)

---

## 1. Problemet och vad som är lika i alla tre

Efter runda 2 är appen tydlig och välordnad men anonym. Fyra saker gör det:

- Nästan ingen färg. Allt är varmgrått med gran på knapparna.
- Samma mönster överallt: vita kort med listrader.
- Inga bilder.
- Typografi utan kontrast och generiska ikoner.

Varje riktning angriper detta från ett eget håll:

| | Bär identiteten | Ändrar mest |
|---|---|---|
| **A. Levande färgspråk** | Färg per område | Färger på kort, ikonrutor och grafer |
| **B. Bento och karaktär** | Form och typografi | Idag och Insikter som rutnät, nytt rubriktypsnitt, stora tal |
| **C. Matglädje** | Bilder och illustrationer | Mat i dag, receptlistan och receptet |

**Samma i alla tre:**

- Struktur, innehåll och ordning från runda 2. Inga nya funktioner.
- Ingen röd eller grön värdering av data. Samma färg över, under och inom målet.
- Värdestatus syns som förut: fylld punkt = ätet, ring = planerat, ≈ = uppskattat, randig del = planerat i mätaren.
- Högst en fylld huvudknapp per vy, i gran.
- Minst 48 dp träffyta. Kontrast enligt avsnitt 8 i `DESIGNPRINCIPER.md` (se avsnitt 7 här).
- Allt fungerar offline. Typsnitt, ikoner och illustrationer följer med appen. Inget hämtas från nätet.
- Ikonvikt, tal som glider, trycklägen och vibration enligt avsnitt 6.

**Den rosa streckade linjen** visar var första skärmen slutar på en vanlig Android-telefon (412 × 915 punkter, ovanför menyn).

---

## 2. Sida vid sida, vy för vy

### 2.1 Idag, efter registrering

| A. Levande färgspråk | B. Bento och karaktär | C. Matglädje |
|---|---|---|
| ![A Idag](a/idag-ljust.png) | ![B Idag](b/idag-ljust.png) | ![C Idag](c/idag-ljust.png) |

### 2.2 Idag i mörkt läge

| A. Levande färgspråk | B. Bento och karaktär | C. Matglädje |
|---|---|---|
| ![A Idag mörkt](a/idag-morkt.png) | ![B Idag mörkt](b/idag-morkt.png) | ![C Idag mörkt](c/idag-morkt.png) |

### 2.3 Vecka

| A. Levande färgspråk | B. Bento och karaktär | C. Matglädje |
|---|---|---|
| ![A Vecka](a/vecka-ljust.png) | ![B Vecka](b/vecka-ljust.png) | ![C Vecka](c/vecka-ljust.png) |

### 2.4 Receptlistan

| A. Levande färgspråk | B. Bento och karaktär | C. Matglädje |
|---|---|---|
| ![A Receptlistan](a/receptlista-ljust.png) | ![B Receptlistan](b/receptlista-ljust.png) | ![C Receptlistan](c/receptlista-ljust.png) |

### 2.5 Ett recept

| A. Levande färgspråk | B. Bento och karaktär | C. Matglädje |
|---|---|---|
| ![A Recept](a/recept-ljust.png) | ![B Recept](b/recept-ljust.png) | ![C Recept](c/recept-ljust.png) |

### 2.6 Utveckling → Insikter

| A. Levande färgspråk | B. Bento och karaktär | C. Matglädje |
|---|---|---|
| ![A Insikter](a/insikter-ljust.png) | ![B Insikter](b/insikter-ljust.png) | ![C Insikter](c/insikter-ljust.png) |

---

## 3. A. Levande färgspråk

**Idé:** färgen talar om *vilket område* något hör till, aldrig om det är bra eller dåligt. Efter några dagar känner man igen maten på aprikos och aktiviteten på havsblått, utan att läsa.

| Område | Ton | Används till |
|---|---|---|
| **Mat** | aprikos/terrakotta | Mat i dag, recept, frysen, betyg, alkohol och extra, måltidsmarkörer, energimätare |
| **Aktivitet** | havsblå | pass, steg, stegförslag |
| **Kropp och vikt** | djupt bläck | trendvikt, takt, midja, dagar med vikt |
| **Plan och handlingar** | gran (som i dag) | knappar, vald flik, dagens dag i Vecka, följsamhet |

![Färger och typsnitt i A](a/palett.png)

**Så används färgen:**

- **Huvudkortet** på Idag och Insikter är fyllt i bläck, med vit text och ljus graf. Det blir vyns tydliga ankare.
- **Områdeskort** (Mat i dag, Aktivitet) får en tonad yta i områdets färg. Mätarens spår blir vitt så att randen för planerat syns.
- **Ikonrutor** får områdets ljusa ton och ikonen i områdets färg. Avsnittsrubriker får en liten fylld symbol i samma färg.
- **Grafer och mätare** ritas i områdets ton. Inom en graf är det alltid en enda färg, så att färgen aldrig värderar.
- Typsnitt, rundning och form är som i dag.

**För**
- Störst skillnad mot i dag för minst arbete. Appen får omedelbart en egen, igenkännbar look.
- Färgen bär information (område) och hjälper att hitta rätt snabbare, som Material 3 Expressive beskriver.
- Fungerar lika bra i mörkt läge: tonerna blir ljusa och mjuka, ytorna djupa.
- Inget nytt att ladda: inga typsnitt, inga bilder.

**Nackdelar och risker**
- Fyra färger plus grå kan bli plottrigt om de används överallt. Regeln måste vara strikt: färg på huvudkort, ikonrutor, grafer och rubriksymboler, inte på text och inte på knappar.
- Terrakotta ligger nära rött och bärnsten. Fel och varning måste därför alltid ha ikon och text, och felröd bör flyttas mot en kallare röd så att de inte förväxlas.
- Mat i rött-orange kan läsas som ”varning” av den som är van vid kaloriappar. Testas bäst på telefonen i några dagar.
- Typografin är fortfarande neutral. A löser ”ingen färg” men bara delvis ”samma mönster överallt”.

**Kostnad att bygga:** liten. Cirka en session.
- Nya tokens (fyra områden × fyra toner, ljust och mörkt) och test för kontrasten.
- En områdesklass på Avsnitt, Ikonruta, Mätare och graferna.
- Gå igenom vyerna och sätta rätt område. Inga nya komponenter.

---

## 4. B. Bento och karaktär

**Idé:** form och typografi bär identiteten. Idag blir ett rutnät där det viktigaste är störst, och rubriker och tal får ett typsnitt med personlighet.

![Färger och typsnitt i B](b/palett.png)

- **Rutnät på Idag:** trendvikt stor över hela bredden. Under den Energi (en rundmätare) och Steg i går, sedan Nästa måltid och Pass i dag. Därefter Att göra och Mat i dag som vanliga avsnitt. Rutnätet tar över mätarna från Mat i dag och Aktivitet, så att inget visas två gånger.
- **Insikter** får samma rutnät: takten stor, förbränning och följsamhet bredvid varandra, prognos och förslaget i hela bredden.
- **Rubriktypsnitt:** *Bricolage Grotesque* (öppen licens SIL OFL 1.1, cirka 75 kB). Det används för sidrubriker, avsnittsrubriker och stora tal. All annan text är Inter som i dag. Det stora talet är 84 px i stället för 52.
- **En mörk ruta per vy** för det man kan göra något åt: Pass i dag (med Klar) och förslaget i Insikter.
- **Fyllda ikoner** i rutor och för det som är aktivt, kontur för det som är inaktivt.
- **Rundning 28 px och mjuka skuggor** på rutor i ljust läge. I mörkt läge inga skuggor, ljusare ytor i stället.
- **Rundmätaren** följer samma regler som den vågräta: fylld båge = ätet, randig = planerat, två streck = målintervallet.

**För**
- Tydligast hierarki. Det viktigaste ser man direkt, och Idag får plats på en skärm.
- Ser mest ”modern app” ut. Typsnittet ger en personlighet som går igen i varje vy.
- Färgerna är desamma som i dag, så risken för förväxling med varning eller värdering är liten.

**Nackdelar och risker**
- Rutnät är svårare med stor text (130 %). Rutorna måste kunna bli en kolumn när texten förstoras.
- Fler former att hålla isär: rutor, listor, rundmätare och vågräta mätare.
- Mörka rutan med en ljus knapp konkurrerar med huvudknappen. Den får bara finnas där det inte finns någon annan huvudknapp.
- Bilder och mat lyfts inte. Receptlistan och receptet förändras minst.
- Bento är ett vanligt mönster just nu och kan kännas daterat om några år.

**Kostnad att bygga:** medel. Cirka två sessioner.
- Typsnittet som WOFF2 (latin med å, ä, ö) och nya typtokens.
- Komponenterna Ruta och Rutnät, och Rundmätare som ny byggsten (geometrin som ren funktion med tester).
- Idag och Insikter byggs om som rutnät. Övriga vyer får typsnitt, rundning och skuggor genom tokens.
- Testa med förstorad text och smal skärm.

---

## 5. C. Matglädje

**Idé:** maten är det man gör varje dag i appen. Bilder och illustrationer gör den vardagliga delen varm och inbjudande, och siffrorna står kvar lugna och neutrala.

![Färger och typsnitt i C](c/palett.png)

- **Dagens middag** är ett stort bildkort i Mat i dag, med namn, status och kcal under bilden. Frukost och lunch är rader med en rund miniatyr.
- **Receptlistan** blir ett rutnät med bilder. Favoriterna ligger överst i en vågrät rad. Det är samma favoriter som filtret visar i dag, bara visade som bilder.
- **Receptet** har en stor bild överst. Innehållet glider upp över bilden med rundade hörn.
- **Vecka** får miniatyrer vid måltiderna och en större bild på Laga-raden. Markörerna (ätet, planerat) står kvar bredvid.
- **Kategorisymboler och tomma lägen** ritas i samma stil: samma linje, två varma toner. De används för recept utan bild, i filter och i tomma vyer.
- **Varmare neutrala toner:** gräddvit bakgrund och brunsvart text i stället för grönaktigt grå.
- **Rubriktypsnitt:** *Fraunces* i sin mjuka variant (SIL OFL 1.1, cirka 60 kB) för rubriker och receptnamn. Tal och all annan text är Inter.
- **Insikter** ändras minst: varmare toner och rubriker, data som förut.

| Ljust | Mörkt |
|---|---|
| ![Illustrationer ljust](c/illustrationer-ljust.png) | ![Illustrationer mörkt](c/illustrationer-morkt.png) |

**Om bilderna.** Appen kan redan spara en egen bild och en miniatyr per recept (Recept → ⋮ → Lägg till bild). Det finns ingen mapp `docs/design/runda3/bilder/`, så matbilderna i skisserna är ritade platshållare. I appen blir det:
- **egen bild finns:** fotot, som i skisserna
- **ingen bild:** kategorins illustration på en varm tonad yta, inte en ritad rätt per recept

**För**
- Mest värme och glädje. Appen känns som en matapp och inte bara en mätapp.
- Lyfter det man faktiskt gör varje dag: väljer, planerar och lagar mat.
- Siffrorna hålls helt neutrala, så tonen från runda 2 är kvar.
- Tomma lägen och recept utan bild får en egen, vänlig form.

**Nackdelar och risker**
- **Står och faller med egna foton.** Utan foton blir rutnätet en vägg av symboler. Effekten kommer först när de flesta recept har bild.
- Bilder tar plats: sidorna blir längre och färre rader syns per skärm (receptlistan visar 4 recept på första skärmen mot 9 i dag).
- Bilder i IndexedDB gör säkerhetskopian större. Det finns redan, men blir märkbart med många foton.
- Vecka blir trångare med miniatyrer: långa namn bryts på två rader.
- Data- och kroppsvyerna (Insikter, Vikt) får nästan ingen ny identitet.

**Kostnad att bygga:** medel till stor. Cirka två till tre sessioner.
- Typsnittet och de varmare tokens.
- Bildkort, bildrutnät och vågrät rad som nya byggstenar. Miniatyrer finns redan.
- Ett tiotal illustrationer (kategorier och tomma lägen) som SVG i appen.
- Mat i dag, receptlistan, receptet och Vecka byggs om.

---

## 6. Gemensamt: ikonvikt, rörelse, tryck och vibration

Gäller alla tre riktningarna och kan byggas oavsett val.

![Gemensamt](gemensamt.png)

| | Regel |
|---|---|
| **Ikonvikt** | En uppsättning (Material Symbols Rounded, vikt 400). 24 px i rader, 20 px i knappar, 18 px i status. Kontur = inaktiv, fylld = aktiv eller vald. Aldrig två vikter bredvid varandra. |
| **Tal som glider** | När ett värde ändras efter en handling rullar bara de siffror som ändras till det nya värdet (240 ms). Mätare växer på samma tid. Aldrig när vyn öppnas och aldrig räkning från 0. |
| **Trycklägen** | Allt tryckbart får direkt en mörkare ton (8–12 %). Knappar krymper till 97 % och fjädrar tillbaka (150 ms). Rader tonas över hela bredden. |
| **Vibration** | `navigator.vibrate(10)`: en kort puls vid avbockning (Handla, Att göra, Klar) och vid sparande (morgonen, ett blad). Inget annat vibrerar. Där det inte stöds händer inget. |
| **Minska rörelse** | Med *Ta bort animationer* på telefonen byts värden direkt, utan rullning eller glidning, och vibrationen stängs av. |

Rörelsen använder de tider som redan finns i `tokens.css` (`--rorelse-kort` 150 ms, `--rorelse` 220 ms, `--rorelse-ark` 320 ms).

---

## 7. Kontrast

Räknat med samma formel som appens `src/lib/kontrast.ts` (WCAG 2.x). Krav: text 4,5:1, grafik och kontroller 3:1, i både ljust och mörkt läge. Alla par klarar kravet. Det svagaste är A:s ljusa terrakotta för *planerat* (randen i mätaren och ringen), 3,1:1 mot kortet. Den ska därför inte ljusas upp mer.

Par som redan kontrolleras i appen (`tokens.test.ts`) och som inte ändras står inte här.

**Riktning A**

| Används till | Par | Krav | Ljust | Mörkt |
|---|---|---|---|---|
| Mat: ikon, linje och text på kort | `mat` på `yta` | 4,5 | 5,9 | 8,2 |
| Mat: text på sidan | `mat` på `bakgrund` | 4,5 | 4,9 | 9,6 |
| Mat: text på tonad yta | `pa-mat-yta` på `mat-yta` | 4,5 | 9,9 | 11,1 |
| Brödtext på tonad matyta | `text` på `mat-yta` | 4,5 | 13,9 | 11,4 |
| Dämpad text på tonad matyta | `text-svag` på `mat-yta` | 4,5 | 6,7 | 7,1 |
| Mat: mätare och ikon på tonad yta | `mat` på `mat-yta` | 3,0 | 4,9 | 7,2 |
| Mat: planerat (rand) och punkter | `mat-svag` på `yta` | 3,0 | 3,1 | 3,9 |
| Aktivitet: ikon, linje och text på kort | `akt` på `yta` | 4,5 | 6,5 | 9,0 |
| Aktivitet: text på tonad yta | `pa-akt-yta` på `akt-yta` | 4,5 | 10,4 | 11,2 |
| Dämpad text på tonad aktivitetsyta | `text-svag` på `akt-yta` | 4,5 | 6,7 | 6,8 |
| Aktivitet: mätare på tonad yta | `akt` på `akt-yta` | 3,0 | 5,4 | 7,6 |
| Kropp: ikon, linje och text på kort | `kropp` på `yta` | 4,5 | 10,6 | 8,8 |
| Kropp: text på tonad yta | `pa-kropp-yta` på `kropp-yta` | 4,5 | 12,3 | 11,1 |
| Dämpad text på tonad kroppsyta | `text-svag` på `kropp-yta` | 4,5 | 6,6 | 6,9 |
| Huvudkortet: stort tal och text | `pa-kropp-fylld` på `kropp-fylld` | 4,5 | 12,0 | 12,2 |
| Huvudkortet: dämpad text | `pa-kropp-fylld-svag` på `kropp-fylld` | 4,5 | 8,2 | 7,8 |
| Huvudkortet: vägningar i grafen | `kropp-fylld-punkt` på `kropp-fylld` | 3,0 | 4,8 | 4,2 |
| Plan och handlingar (gran) på kort | `plan` på `yta` | 4,5 | 6,7 | 8,9 |
| Plan och handlingar (gran) på sidan | `plan` på `bakgrund` | 4,5 | 5,6 | 10,5 |
| Text på tonad knapp | `pa-plan-yta` på `plan-yta` | 4,5 | 9,6 | 9,6 |
| Text på huvudknapp | `accent-text` på `accent` | 4,5 | 6,8 | 7,9 |

**Riktning B**

| Används till | Par | Krav | Ljust | Mörkt |
|---|---|---|---|---|
| Text på sidan | `text` på `bakgrund` | 4,5 | 15,4 | 16,3 |
| Dämpad text på sidan | `text-svag` på `bakgrund` | 4,5 | 7,1 | 9,5 |
| Dämpad text i rutor | `text-svag` på `yta` | 4,5 | 8,2 | 8,2 |
| Gran på rutor | `accent` på `yta` | 4,5 | 6,8 | 9,2 |
| Gran på sidan | `accent` på `bakgrund` | 4,5 | 5,9 | 10,7 |
| Text i tonad ruta (nästa måltid) | `pa-accent-yta` på `accent-yta` | 4,5 | 9,6 | 9,6 |
| Data: tal och trendlinje | `data` på `yta` | 4,5 | 7,6 | 8,7 |
| Data: vägningar och planerat | `data-svag` på `yta` | 3,0 | 3,8 | 4,0 |
| Mörk ruta: tal och text | `pa-ruta-fylld` på `ruta-fylld` | 4,5 | 13,5 | 10,8 |
| Mörk ruta: dämpad text | `pa-ruta-fylld-svag` på `ruta-fylld` | 4,5 | 8,3 | 6,6 |
| Kontur (kryssrutor, inaktiva ikoner) | `kontur` på `yta` | 3,0 | 4,1 | 5,1 |
| Text på huvudknapp | `accent-text` på `accent` | 4,5 | 6,8 | 7,9 |

**Riktning C**

| Används till | Par | Krav | Ljust | Mörkt |
|---|---|---|---|---|
| Text på sidan | `text` på `bakgrund` | 4,5 | 13,9 | 15,6 |
| Dämpad text på sidan | `text-svag` på `bakgrund` | 4,5 | 6,8 | 9,4 |
| Dämpad text på kort | `text-svag` på `yta` | 4,5 | 7,8 | 8,4 |
| Dämpad text i tonad ruta | `text-svag` på `yta-hog` | 4,5 | 6,9 | 7,3 |
| Gran på kort | `accent` på `yta` | 4,5 | 6,6 | 9,3 |
| Gran på sidan | `accent` på `bakgrund` | 4,5 | 5,8 | 10,5 |
| Text på tonad knapp | `pa-accent-yta` på `accent-yta` | 4,5 | 9,6 | 9,6 |
| Data: tal och trendlinje | `data` på `yta` | 4,5 | 7,4 | 8,9 |
| Data: vägningar och planerat | `data-svag` på `yta` | 3,0 | 3,8 | 4,0 |
| Kontur (kryssrutor, inaktiva ikoner) | `kontur` på `yta` | 3,0 | 4,2 | 4,8 |
| Kontur på sidan | `kontur` på `bakgrund` | 3,0 | 3,7 | 5,4 |
| Text på huvudknapp | `accent-text` på `accent` | 4,5 | 6,8 | 7,9 |

Alla par klarar kravet i båda lägena.

---

## 8. Jämförelse och rekommendation

| | A. Färg | B. Bento | C. Matglädje |
|---|---|---|---|
| Egen identitet | stor | stor | stor i matvyerna, liten i data |
| Modern och professionell, men lugn | ja, om färgen hålls strikt | mest modern | varmast, minst ”verktyg” |
| Tydlig huvudhandling | som i dag | tydligast | som i dag |
| Data utan värdering | ja (färg per område) | ja | ja |
| Mörkt läge | mycket bra | bra | bra, bilderna dämpas |
| Fungerar utan egna foton | ja | ja | delvis |
| Kostnad | liten (1 session) | medel (2) | medel–stor (2–3) |

**Rekommendation: en blandning med A som grund.**

1. **A:s färgspråk** för hela appen. Det ger mest identitet för minst arbete och löser det största problemet, att appen saknar färg. Huvudkortet i bläck på Idag och Insikter, områdesfärg på ikonrutor, rubriksymboler och grafer. Hellre sparsamt med helt tonade kort: bara Mat i dag och Aktivitet på Idag.
2. **B:s typografi och form, men inte rutnätet överallt.** Bricolage Grotesque för sidrubriker och stora tal, 28 px rundning, fyllda ikoner för aktivt och mjuka skuggor i ljust läge. På Idag räcker en rad med två rutor (Energi och Steg i går) under trendvikten. Insikter behåller sin form från runda 2.
3. **C:s bilder där det finns egna foton.** Dagens middag som bildkort och en stor bild överst i receptet, *när receptet har en bild*. Receptlistan som bildrutnät först när de flesta recept har foto. Annars listan med kategorisymboler i C:s stil. Tomma lägen med C:s illustrationer.

Byggordning för blandningen: (a) gemensamt (ikonvikt, tryck, vibration, tal som glider) och tokens för A, (b) typsnitt och form från B, (c) Idag och Insikter, (d) bilder och illustrationer från C i Mat i dag, receptet och tomma lägen. Ungefär tre sessioner.

Om du hellre vill ha en ren riktning: **A**. Den har minst risk och syns direkt.

---

## 9. Öppna frågor

1. **Vilken riktning eller blandning?** Rekommendationen står i avsnitt 8.
2. **Appar du tycker känns moderna.** I uppdraget stod en platshållare (”[fyll i, t.ex. Oura, Strava, Spotify, min bankapp]”) som inte var ifylld. Skisserna bygger därför bara på principerna. Skriv gärna två eller tre appar, så stämmer jag av blandningen mot dem. Utseendet kopieras inte, men känslan kan jämföras.
3. **Terrakotta för mat (A).** Känns den varm eller som en varning? Alternativet är en mjukare aprikos med mörkare text.
4. **Vibration.** Ska den följa *Ta bort animationer*, som i förslaget, eller ha en egen inställning?
5. **Egna foton (C).** Har du, eller tänker du ta, foton på de flesta recepten? Det avgör hur mycket av C som är värt att bygga.
6. **Typsnitt.** Bricolage Grotesque (B) eller Fraunces (C) för rubriker, eller Inter som i dag?

---

## 10. Skapa om bilderna

Koden finns i `skisskod/` och bygger på byggstenarna från runda 2. Den behöver Playwright och de här paketen i en egen mapp (följer inte med appen):
- `@material-symbols/svg-400` (Apache 2.0)
- `@fontsource-variable/bricolage-grotesque` och `@fontsource-variable/fraunces` (SIL OFL 1.1)
- `marked` (för PDF:en)

```bash
SKISS_PAKET=<mapp med node_modules> node docs/design/runda3/skisskod/skisser.mjs
```

```bash
node docs/design/runda3/skisskod/kontrast.mjs
```

```bash
SKISS_PAKET=<mapp med node_modules> node docs/design/runda3/skisskod/dokument.mjs
```

- `paletter.mjs`: färgerna i de tre riktningarna och paren som kontrastkontrolleras
- `kontrast.mjs`: räknar kontrasten och skriver tabellen i avsnitt 7
- `gemensam.mjs`: data, grafer, mätare och sidmallen
- `riktning-a.mjs`, `riktning-b.mjs`, `riktning-c.mjs`: vyerna i varje riktning
- `illustrationer.mjs`: platshållarbilderna, kategorisymbolerna och tomma lägen i C
- `extra.mjs`: bilderna för det gemensamma, färgerna och illustrationerna
- `skisser.mjs`: tar alla bilder. `dokument.mjs`: gör PDF:en av README och bilderna

Bilderna är komprimerade till 200 färger för att hålla nere storleken.
