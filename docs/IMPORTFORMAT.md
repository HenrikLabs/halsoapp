# Importformat – version 1

> Formatet som AI-coachen (eller annat verktyg) använder för att skicka recept, veckomenyer, program, träningsprogram och dagsloggar till appen. Fältnamnen är desamma som i `DATAMODELL.md`. Instruktionen till coachen finns i `AI-INSTRUKTION.md`.
>
> Alla exempel är påhittade.

## 1. Kuvertet

Varje import är ett JSON-objekt med fyra fält:

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "recept",
  "data": []
}
```

| Fält | Värde |
|---|---|
| `format` | Alltid `"halsoapp"` |
| `version` | Formatets version. Nu `1`. |
| `typ` | `"recept"`, `"veckomeny"`, `"program"`, `"traningsprogram"` eller `"dagslogg"` |
| `data` | Alltid en lista, även om den bara har ett element |

Flera kuvert kan skickas på en gång, antingen som en lista `[ {...}, {...} ]` eller som flera kodblock i samma text.

## 2. Gemensamma regler

- **Fältnamn** utan å, ä och ö (`naringPerPortion`). **Text** på svenska med å, ä och ö.
- **Datum** som `"YYYY-MM-DD"`.
- **Tal** som JSON-tal med punkt: `80.5`, inte `"80,5"`. (Appen accepterar ändå text med komma och mellanslag, se avsnitt 9.)
- **Okänt värde:** `null` eller utelämna fältet. Aldrig `0` för något som är okänt.
- **Enheter:** `g`, `kg`, `ml`, `dl`, `l`, `msk`, `tsk`, `krm`, `st`.
- **Veckodagar:** 1 = måndag … 7 = söndag.

## 3. Recept

| Fält | Krävs | Kommentar |
|---|---|---|
| `namn` | ja | |
| `portioner` | ja | Antal portioner som mängderna gäller |
| `ingredienser` | ja | Se nedan |
| `instruktioner` | ja | Lista, ett steg per element |
| `naringPerPortion` | nej | `kcal`, `protein`, `kolhydrater`, `fett`, `fiber` (gram). Uppskattningar. |
| `beskrivning`, `tillagningssatt`, `forvaring`, `infrysning`, `uppvarmning`, `alternativ`, `kalla` | nej | Text |
| `aktivTidMin`, `totalTidMin` | nej | Minuter |
| `taggar` | nej | Lista med text |
| `betyg` | nej | Heltal 1–5. Annat värde hoppas över med en varning. |
| `favorit` | nej | `true` eller `false` |
| `anteckningar` | nej | Egna anteckningar |

`betyg`, `favorit` och `anteckningar` är användarens egna fält. Coachen behöver inte skicka dem, men de följer med när receptbiblioteket exporteras från appen så att en export kan importeras igen.

**Bilder** ingår inte i formatet. Ett fält som `bild` eller `bildUrl` ignoreras och listas som okänt fält – appen hämtar aldrig något från nätet. Bilder läggs till i appen (en i taget på receptet, eller många på en gång via *Recept → Lägg till bilder*, där filnamnet matchas mot receptnamnet) och följer med i säkerhetskopian, inte i receptfilen.

**Ingrediens:**

| Fält | Krävs | Kommentar |
|---|---|---|
| `namn` | ja | Råvarans namn i grundform, enkelt och konsekvent: ”gul lök”, inte ”1 finhackad gul lök”. Se *Ingrediensnamn* nedan. |
| `mangd` | nej | Tal för hela receptet. `null` = efter smak. |
| `enhet` | nej | En av enheterna ovan |
| `kategori` | nej | Se kategorilistan nedan |
| `basvara` | nej | `true` för salt, peppar, olja, kryddor och liknande |
| `anteckning` | nej | Hur den förbereds: ”finhackad”, ”riven” |

**Ingrediensnamn.** Inköpslistan summerar ingredienser med samma namn (gemener, utan extra mellanslag) från alla recept. Därför ska samma råvara alltid ha samma enkla namn, till exempel ”gul lök”, ”kycklingfilé”, ”krossade tomater”. Mängd, märke och förberedelse hör inte till namnet – förberedelsen skrivs i `anteckning`. ”Kycklingfilé” och ”kycklingbröst” blir två olika varor på listan (synonymer hanteras inte i version 1).

**Kategorier** (förslag – användaren kan byta namn och ordning i appen): Frukt och grönt, Kött och chark, Mejeri och ägg, Bröd, Skafferi, Fryst, Kryddor, Övrigt.

**Taggar** (förslag): vardag, helg, gratäng, ugnsrätt, meal prep, gryta, soppa, sallad, pasta, proteinrikt, lågkolhydrat, keto, snabbt, frysvänligt. Egna taggar är tillåtna. Taggar sparas med gemener, och dubbletter tas bort. I appen går det att filtrera på alla taggar, både förslagen och egna.

**Exempel:**

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "recept",
  "data": [
    {
      "namn": "Kycklinggratäng med potatis",
      "beskrivning": "Krämig vardagsgratäng som räcker flera dagar.",
      "portioner": 4,
      "aktivTidMin": 20,
      "totalTidMin": 60,
      "ingredienser": [
        { "namn": "kycklingfilé", "mangd": 600, "enhet": "g", "kategori": "Kött och chark" },
        { "namn": "potatis", "mangd": 800, "enhet": "g", "kategori": "Frukt och grönt", "anteckning": "tunna skivor" },
        { "namn": "gul lök", "mangd": 1, "enhet": "st", "kategori": "Frukt och grönt", "anteckning": "finhackad" },
        { "namn": "broccoli", "mangd": 150, "enhet": "g", "kategori": "Fryst" },
        { "namn": "matlagningsgrädde 15 %", "mangd": 2, "enhet": "dl", "kategori": "Mejeri och ägg" },
        { "namn": "riven ost 17 %", "mangd": 100, "enhet": "g", "kategori": "Mejeri och ägg" },
        { "namn": "salt", "mangd": 1, "enhet": "tsk", "kategori": "Kryddor", "basvara": true },
        { "namn": "svartpeppar", "mangd": null, "enhet": null, "kategori": "Kryddor", "basvara": true, "anteckning": "efter smak" }
      ],
      "instruktioner": [
        "Sätt ugnen på 200 °C.",
        "Skär kycklingen i bitar och lägg i en smord form med potatis, lök och broccoli.",
        "Krydda med salt och peppar och häll över grädden.",
        "Strö över osten och baka i 40 minuter tills potatisen är mjuk."
      ],
      "naringPerPortion": { "kcal": 500, "protein": 48, "kolhydrater": 40, "fett": 15, "fiber": 5 },
      "tillagningssatt": "ugn",
      "taggar": ["vardag", "gratäng", "meal prep", "proteinrikt", "frysvänligt"],
      "forvaring": "Kyl i upp till 3 dagar.",
      "infrysning": "Frys i portionslådor.",
      "uppvarmning": "Mikro 3–4 minuter eller ugn 150 °C i 15 minuter.",
      "alternativ": "Byt broccoli mot blomkål.",
      "kalla": "AI-coach"
    }
  ]
}
```

## 4. Veckomeny

En veckomeny består av **tillagningar** (vad som lagas, när och hur många portioner) och **måltider** (vad som äts när). Ingredienserna till inköpslistan kommer från tillagningarna.

**Tillagning:**

| Fält | Krävs | Kommentar |
|---|---|---|
| `ref` | ja | Kort namn som måltiderna hänvisar till, t.ex. `"gratang"` |
| `recept` | ja | Receptets namn. Matchas mot biblioteket och mot recept i samma import. |
| `datum` | ja | Dag då den lagas |
| `portioner` | ja | |
| `frys` | nej | Antal portioner som fryses direkt. Förval 0. |

Portioner som inte används av någon måltid och inte fryses hamnar i kylen som rester. En portion kan inte ätas före dagen den lagas.

**Måltid:**

| Fält | Krävs | Kommentar |
|---|---|---|
| `datum` | ja | |
| `typ` | ja | `"frukost"`, `"lunch"`, `"middag"`, `"mellanmal"` |
| `sort` | ja | `"portion"`, `"standard"`, `"matsal"`, `"ute"`, `"okant"` |
| `tillagning` | om `portion` | En `ref` |
| `standard` | om `standard` | Standardmåltidens namn |
| `storlek` | om `matsal` | `"latt"`, `"normal"`, `"stor"`. Saknas den används `"normal"`. |
| `beskrivning` | nej | För matsal och ute |
| `kcal` | nej | För ute: uppskattad energi. Saknas den är näringen okänd. |

**Standardmåltid** (valfri lista `standardmaltider`):

| Fält | Krävs | Kommentar |
|---|---|---|
| `namn` | ja | Samma namn som måltiderna använder i `standard` |
| `typ` | nej | `"frukost"`, `"lunch"`, `"middag"`, `"mellanmal"`. Saknas den tas typen från första måltiden som använder den. |
| `beskrivning` | nej | |
| `naring` | nej | `kcal`, `protein`, `kolhydrater`, `fett`, `fiber` per gång – samma regler som receptets näring |

En standardmåltid som redan finns i appen (samma namn) ändras inte – din version behålls. En som saknas skapas med näringen ur listan. Saknas den i listan också skapas den utan näring och markeras *Näring saknas* i appen tills du fyller i den.

En veckomeny kan också ha `recept` – en lista med nya recept i samma format som i avsnitt 3 – och ett valfritt `namn`.

**Exempel:**

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "veckomeny",
  "data": [
    {
      "namn": "Exempelvecka",
      "standardmaltider": [
        { "namn": "Havregrynsgröt", "typ": "frukost", "beskrivning": "med bär och mjölk", "naring": { "kcal": 350, "protein": 15, "kolhydrater": 50, "fett": 8, "fiber": 6 } }
      ],
      "tillagningar": [
        { "ref": "gratang", "recept": "Kycklinggratäng med potatis", "datum": "2027-01-10", "portioner": 4, "frys": 1 }
      ],
      "maltider": [
        { "datum": "2027-01-10", "typ": "middag", "sort": "portion", "tillagning": "gratang" },
        { "datum": "2027-01-11", "typ": "frukost", "sort": "standard", "standard": "Havregrynsgröt" },
        { "datum": "2027-01-11", "typ": "lunch", "sort": "matsal", "storlek": "normal" },
        { "datum": "2027-01-11", "typ": "middag", "sort": "portion", "tillagning": "gratang" },
        { "datum": "2027-01-12", "typ": "lunch", "sort": "matsal", "storlek": "latt", "beskrivning": "soppa och bröd" },
        { "datum": "2027-01-12", "typ": "middag", "sort": "portion", "tillagning": "gratang" },
        { "datum": "2027-01-13", "typ": "middag", "sort": "ute", "beskrivning": "middag hos vänner" }
      ]
    }
  ]
}
```

Resultat: gratängen lagas en gång (ingredienser för 4 portioner på inköpslistan), äts tre gånger, och 1 portion fryses.

## 5. Program

| Fält | Krävs | Kommentar |
|---|---|---|
| `namn` | ja | |
| `sort` | nej | `"huvud"` (förval) eller `"utmaning"` |
| `startdatum`, `slutdatum` | nej | `slutdatum: null` = tills vidare |
| `beskrivning` | nej | |
| `mal` | nej | Lista: `typ` (`vikt`, `steg`, `kcal`, `protein`, `pass`, `vana`, `annat`), `varde` eller intervallet `min`/`max` (t.ex. energi `min: 1800, max: 2000`, protein `min: 120`), `enhet`, `text` |

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "program",
  "data": [
    {
      "namn": "Exempelprogram vår",
      "sort": "huvud",
      "startdatum": "2027-01-11",
      "slutdatum": null,
      "beskrivning": "Fokus på regelbundna måltider och daglig rörelse.",
      "mal": [
        { "typ": "steg", "varde": 8000, "enhet": "steg per dag", "text": "I snitt 8 000 steg per dag" },
        { "typ": "protein", "varde": 120, "enhet": "g per dag", "text": "Cirka 120 g protein per dag" },
        { "typ": "pass", "varde": 3, "enhet": "pass per vecka", "text": "Tre pass i veckan" }
      ]
    },
    {
      "namn": "Alkoholfri januari",
      "sort": "utmaning",
      "startdatum": "2027-01-01",
      "slutdatum": "2027-01-31",
      "mal": [
        { "typ": "vana", "varde": null, "enhet": null, "text": "Alkoholfri dag" }
      ]
    }
  ]
}
```

## 6. Träningsprogram

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "traningsprogram",
  "data": [
    {
      "namn": "Exempel: kom igång",
      "startdatum": "2027-01-11",
      "slutdatum": null,
      "pass": [
        { "namn": "Promenad", "typ": "promenad", "veckodagar": [1, 3, 5], "varaktighetMin": 30 },
        {
          "namn": "Kroppsvikt A",
          "typ": "kroppsvikt",
          "veckodagar": [2, 6],
          "varaktighetMin": 20,
          "ovningar": [
            { "namn": "Knäböj mot stol", "set": 2, "reps": 10 },
            { "namn": "Armhävningar mot bänk", "set": 2, "reps": 8 },
            { "namn": "Planka", "set": 2, "sekunder": 20 }
          ]
        }
      ]
    }
  ]
}
```

Passtyper: `promenad`, `kroppsvikt`, `styrka`, `kondition`, `simning`, `annat`. Övningar: `namn`, `set`, `reps`, `sekunder`, `belastningKg` – alla utom namn valfria.

- `veckodagar` är ISO-veckodagar: 1 = måndag … 7 = söndag. Ogiltiga dagar hoppas över med en varning; ett pass utan veckodagar sparas men läggs inte ut i veckan.
- `startdatum` och `slutdatum` är valfria (`ÅÅÅÅ-MM-DD`). Utan startdatum gäller programmet direkt; `slutdatum: null` = tills vidare.
- **Simning** anges med tid (`varaktighetMin`). Längder och bassäng anges inte i programmet utan när passet registreras i appen; distansen räknas då fram (längder × bassäng) och sparas i km.
- Efter importen läggs passen ut som *planerade* i innevarande och nästa vecka, från importdagen. De syns i Vecka och på Idag.
- *Ersätt* behåller programmets id, byter ut passmallarna och tar bort kommande planerade pass från de gamla mallarna. Genomförda pass och historik rörs inte.
- Tolerant: okänd passtyp blir `annat`, tal som inte kan läsas blir tomma (`null`), och båda visas som varningar i förhandsgranskningen. Ett program utan namn eller utan pass kan inte importeras.

## 7. Dagslogg

### JSON

Alla fält utom `datum` är valfria: `vikt`, `steg`, `sovnTimmar`, `sovnKvalitet`, `energi`, `hunger`, `mattnad` (skalor 1–5), `foljsamhet` (`"ja"`, `"delvis"`, `"nej"`), `kommentar`.

> **Just nu (fas 4)** importeras bara `vikt` och `steg` från JSON, med samma regler som radformatet. Övriga fält visas i förhandsgranskningen som ”Importeras inte än” och hoppas över.

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "dagslogg",
  "data": [
    { "datum": "2027-01-11", "vikt": 80.0, "steg": 6500 },
    { "datum": "2027-01-12", "vikt": null, "steg": 7200, "energi": 4 },
    { "datum": "2027-01-13", "vikt": 79.8, "sovnTimmar": 7.5, "kommentar": "Sov dåligt." }
  ]
}
```

### Radformat

För det som loggats någon annanstans, t.ex. i en anteckning i telefonen. En rad per dag:

```
datum;vikt;steg
2027-01-11;80,0;6500
2027-01-12;;7200
2027-01-13;79,8;
```

- Fälten skiljs med semikolon. Vikt med komma eller punkt. Steg får ha mellanslag (`6 500`).
- Tomt fält = okänt.
- En rubrikrad (`datum;vikt;steg`), tomma rader och rader som börjar med `#` hoppas över.
- Rader som inte går att tolka visas i förhandsgranskningen med radnummer.

## 8. Validering och förhandsgranskning

Inget sparas förrän användaren har sett förhandsgranskningen och tryckt **Importera**.

Importen nås från *Recept → + → Importera recept* och *Inställningar → Import och export*. Text kan klistras in, och en eller **flera filer** (`.json`, `.txt`) kan väljas på en gång. Allt som klistras in eller väljs slås ihop till en förhandsgranskning.

**Förhandsgranskningen visar fyra grupper:**

| Grupp | Betyder |
|---|---|
| Läggs till | Nytt, krockar inte med något |
| Ändras | Finns redan med andra värden. Kräver uttrycklig bekräftelse per post eller för alla. |
| Hoppas över | Exakt dubblett, eller användaren valde att hoppa över |
| Fel | Kan inte importeras. Orsaken visas. |

Varningar (t.ex. avvikande näring) visas vid posten men stoppar inte importen.

**Dubbletter**

| Typ | Räknas som samma om | Val |
|---|---|---|
| Recept | Samma namn (gemener, utan extra mellanslag) som ett recept som inte är arkiverat | Hoppa över (förval), ersätt, eller importera som kopia – för alla dubbletter på en gång eller per recept. Exakt likadant innehåll hoppas över direkt. Samma namn två gånger i samma import: den andra hoppas över. |
| Dagslogg | Samma datum | Fält som är tomma i appen fylls i (*läggs till*). Fält med annat värde *ändras* bara efter bekräftelse. |
| Veckomeny | Det finns redan en måltid samma dag och måltidstyp | Ersätt eller behåll befintlig |
| Program | Samma namn och startdatum | Hoppa över eller ersätt |
| Träningsprogram | Samma namn (gemener, utan extra mellanslag) som ett program som inte är arkiverat | Hoppa över (förval) eller ersätt |

**Recept: vad *Ersätt* och *Kopia* gör**

- *Ersätt* skriver över receptets innehåll men behåller receptet (samma id), och därmed bilden, tillagningar som pekar på det, och användarens betyg, favorit och egna anteckningar om importen inte anger egna.
- *Kopia* importerar receptet som ett nytt recept med namnet ”X (2)” (eller nästa lediga nummer).
- Förhandsgranskningen visar vilka fält som skiljer. Användarens egna fält räknas inte som skillnad.

I appen heter grupperna *Läggs till*, *Finns redan med annat innehåll*, *Hoppas över* och *Fel – kan inte importeras*.

**Rimlighetskontroll av näring** (recept och standardmåltider)

- Beräknat: `4 × protein + 4 × kolhydrater + 9 × fett + 2 × fiber`.
- Avviker `kcal` mer än 15 % från det beräknade visas en varning: ”Angivet 650 kcal, beräknat 500 kcal (+30 %)”.
- Saknas något av värdena visas ”kan inte kontrolleras”. Importen stoppas aldrig av detta.

**Rimliga intervall** (utanför → varning)

| Fält | Intervall |
|---|---|
| `vikt` | 25–350 kg |
| `steg` | 0–100 000 |
| `sovnTimmar` | 0–24 |
| Skalor | 1–5 (utanför → fel) |
| `portioner` | 1–50 |
| `datum` | Giltigt datum. Framtida datum i dagslogg → varning. |

**Veckomeny:** ett recept som inte finns i biblioteket eller i samma import ger *fel* för den tillagningen och dess måltider. Ett recept som bara finns i samma import importeras först, i receptdelen av förhandsgranskningen; sedan kan veckomenyn importeras. En standardmåltid som inte finns skapas – med näringen ur `standardmaltider` om den finns där, annars utan näring – och visas under *Läggs till* med sin näring eller *Näring saknas*. En standardmåltid som redan finns ändras aldrig. Fler måltider (plus frysportioner) på en tillagning än den har portioner ger *fel*. Två måltider på samma dag och måltidstyp ger *fel* för den andra. En måltid som redan är registrerad (genomförd eller ej äten) rörs aldrig. En tillagning av samma recept samma dag som redan finns *hoppas över*, med sina måltider – så blir det inga dubbla ingredienser om samma meny importeras två gånger. Matsalsvärden kopieras från inställningarna. Importen kan ångras direkt efteråt.

## 9. Tolerant tolkning

Text som klistras in från en AI-chatt innehåller ofta mer än JSON. Appen gör så här, i ordning:

1. Finns kodblock (```` ```json ... ``` ```` eller ```` ``` ... ``` ````) används innehållet i varje block.
2. Annars används texten från första `{` eller `[` till motsvarande sista `}` eller `]`.
3. Går det inte att tolka görs försiktiga rättningar: typografiska citattecken (`” “`) blir raka, avslutande kommatecken före `}` och `]` tas bort. Rättningarna visas.
4. Ser texten ut som radformatet tolkas den som dagslogg.
5. Saknas kuvertet gissar appen typen: objekt med `ingredienser` är recept, objekt med `datum` och `vikt` eller `steg` är dagslogg. En varning visas.

**Tal och enheter**

- `"80,5"`, `"6 500"` och `"80.5"` accepteras som tal.
- Enhetssynonymer: gram → g, kilo → kg, liter → l, deciliter → dl, matsked → msk, tesked → tsk, kryddmått → krm, styck/st. → st. `cl` räknas om till ml (× 10) med en notis.
- Okänd enhet: ingrediensen importeras med `mangd: null`, originaltexten läggs i `anteckning` och en varning visas. Enheten gissas aldrig tyst.

## 10. Versioner

- `version` höjs bara när ett ändrat format skulle tolkas fel av en äldre app.
- Nya **valfria** fält kräver ingen ny version. Okända fält ignoreras och listas som information i förhandsgranskningen.
- En import med högre version än appen förstår avvisas: ”Formatet är nyare än appen. Uppdatera appen och försök igen.”
- När version 2 införs kan appen fortfarande läsa version 1.
