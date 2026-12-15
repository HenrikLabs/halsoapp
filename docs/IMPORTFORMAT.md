# Importformat – version 1

> Formatet som AI-coachen (eller annat verktyg) använder för att skicka recept, veckomenyer, program, träningsprogram och dagsloggar till appen. Fältnamnen är desamma som i `DATAMODELL.md`. Instruktionen till coachen finns i `AI-INSTRUKTION.md`, bilderna beskrivs i `BILDER.md` och ett maskinläsbart schema finns i `import-schema.json`.
>
> Alla exempel är påhittade.

## Innehåll

1. Kuvertet
2. Gemensamma regler och datatyper
3. Recept
4. Veckomeny
5. Program
6. Träningsprogram
7. Dagslogg
8. Validering, fel och förhandsgranskning
9. Tolerant tolkning
10. Måttenheter och inköpslistan
11. JSON-schemat
12. Versioner

## 1. Kuvertet

Varje import är ett JSON-objekt med fyra fält:

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "recept",
  "data": [
    {
      "namn": "Exempelsoppa",
      "portioner": 2,
      "ingredienser": [{ "namn": "testmorot", "mangd": 300, "enhet": "g" }],
      "instruktioner": ["Koka morötterna mjuka och mixa."]
    }
  ]
}
```

| Fält | Krävs | Typ | Värde |
|---|---|---|---|
| `format` | ja | text | Alltid `"halsoapp"`. Ett annat värde ger en varning men tolkas ändå. |
| `version` | ja | heltal | Formatets version. Nu `1`. En högre version avvisas. |
| `typ` | ja | text | `"recept"`, `"veckomeny"`, `"program"`, `"traningsprogram"` eller `"dagslogg"` |
| `data` | ja | lista | Alltid en lista, även om den bara har ett element |

Flera kuvert kan skickas på en gång, antingen som en lista `[ {...}, {...} ]` eller som flera kodblock i samma text.

## 2. Gemensamma regler och datatyper

- **Fältnamn** utan å, ä och ö (`naringPerPortion`). **Text** på svenska med å, ä och ö.
- **Datum** som text `"YYYY-MM-DD"`.
- **Tal** som JSON-tal med punkt: `80.5`, inte `"80,5"`. (Appen accepterar ändå text med komma och mellanslag, se avsnitt 9.)
- **Okänt värde:** `null` eller utelämna fältet – det betyder samma sak. Aldrig `0` för något som är okänt.
- **Enheter:** `g`, `kg`, `ml`, `dl`, `l`, `msk`, `tsk`, `krm`, `st`.
- **Veckodagar:** 1 = måndag … 7 = söndag.

Datatyperna i tabellerna nedan:

| Typ | Betyder |
|---|---|
| text | JSON-sträng |
| tal | JSON-tal (heltal eller decimal) |
| heltal | JSON-tal utan decimaler |
| sant/falskt | `true` eller `false` |
| datum | text `"YYYY-MM-DD"` |
| lista | JSON-lista |
| objekt | JSON-objekt |

Kolumnen **null** säger om fältet får vara `null`. Ett frivilligt fält som utelämnas räknas som `null` (eller som förvalet där ett sådant anges). Obligatoriska fält får aldrig vara `null`.

## 3. Recept

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `namn` | ja | text | nej | Receptets namn. Avgör dubbletter (avsnitt 8). |
| `portioner` | ja | tal > 0 | nej | Antal portioner som mängderna gäller. Utanför 1–50 → varning. |
| `ingredienser` | ja | lista med ingredienser | nej | Minst en. Se nedan. |
| `instruktioner` | ja | lista med text | nej | Ett steg per element. En enda text delas upp per rad, med en varning. |
| `naringPerPortion` | nej | objekt | ja | `kcal`, `protein`, `kolhydrater`, `fett`, `fiber` (gram), var och en tal ≥ 0 eller `null`. |
| `naringsstatus` | nej | text | ja | `"uppskattat"` (förval), `"beraknat"` eller `"kontrollerat"`. Se nedan. |
| `naringskalla` | nej | text | ja | Var näringsvärdena kommer ifrån, t.ex. `"Matvaretabellen"`. `null` när näringen är uppskattad. |
| `kategori` | nej | text | ja | En av kategorierna nedan. `null` = räknas fram ur namn och taggar. |
| `kalla` | nej | text | ja | Receptets källa: en webbplats, en bok, `"AI-coach"` … |
| `upphovsperson` | nej | text | ja | Den som skrev originalreceptet. |
| `receptUrl` | nej | text | ja | Länk till originalet. Måste börja med `http://` eller `https://`, annars varning och `null`. |
| `anpassning` | nej | text | ja | Vad som ändrats från originalet. |
| `bildfil` | nej | text | ja | Exakt filnamn på receptets bild, t.ex. `"kycklinggratang.jpg"`. Se nedan och `BILDER.md`. |
| `bildkalla` | nej | text | ja | Var bilden kommer ifrån, t.ex. `"Eget foto"`. |
| `beskrivning`, `tillagningssatt`, `forvaring`, `infrysning`, `uppvarmning`, `alternativ` | nej | text | ja | |
| `aktivTidMin`, `totalTidMin` | nej | tal ≥ 0 | ja | Minuter |
| `taggar` | nej | lista med text | – | Från den fasta listan nedan. Sparas med gemener, dubbletter tas bort. En text med kommatecken delas upp. En tagg utanför listan ger en varning. |
| `betyg` | nej | heltal 1–5 | ja | Annat värde hoppas över med en varning. |
| `favorit` | nej | sant/falskt | – | Förval `false`. |
| `anteckningar` | nej | text | ja | Egna anteckningar |

`betyg`, `favorit` och `anteckningar` är användarens egna fält. Coachen behöver inte skicka dem, men de följer med när receptbiblioteket exporteras från appen så att en export kan importeras igen.

Fälten `id`, `skapad`, `andrad`, `arExempel` och `arkiverad` sätts av appen. De ignoreras utan att nämnas.

**Ingrediens:**

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `namn` | ja | text | nej | Råvarans namn i grundform, enkelt och konsekvent: ”gul lök”, inte ”1 finhackad gul lök”. Se *Ingrediensnamn* nedan. |
| `mangd` | nej | tal ≥ 0 | ja | För hela receptet. `null` = efter smak eller okänd mängd. |
| `enhet` | nej | text | ja | En av enheterna ovan. Synonymer accepteras (avsnitt 9). |
| `kategori` | nej | text | ja | Butikens avdelning, se listan nedan |
| `basvara` | nej | sant/falskt | – | `true` för salt, peppar, olja, kryddor och liknande. Förval `false`. |
| `anteckning` | nej | text | ja | Hur den förbereds: ”finhackad”, ”riven”, ”till formen” |

En ingrediens kan också skrivas som text (`"2 dl matlagningsgrädde 15 %"`). Den tolkas då med en varning.

### Näringsstatus

Näringsvärden i recept är alltid uppskattningar och visas med ≈ i appen, oavsett status. Statusen säger hur säker uppskattningen är:

| Värde | Betyder |
|---|---|
| `uppskattat` | Helheten är uppskattad (förval). |
| `beraknat` | Alla ingredienser är näringsberäknade från en näringsdatabas och summerade. |
| `kontrollerat` | Beräkningen och receptet är granskade av användaren. |

*Provlagat* är ingen status i filen. Appen räknar fram den: ett recept är provlagat när det har en tillagning som markerats som lagad, och appen visar hur många gånger.

### Kategori

| Värde | Visas som |
|---|---|
| `pasta` | Pasta |
| `gryta` | Gryta |
| `gratang` | Gratäng |
| `ugnsratt` | Ugnsrätt |
| `soppa` | Soppa |
| `sallad` | Sallad |
| `tacos` | Tacos och wraps |
| `pizza` | Pizza |
| `frukost` | Frukost |
| `ovrigt` | Övrigt |

Appen accepterar också namnet (`"Gratäng"`) och några synonymer (`"grytor"`, `"wraps"`, `"ugn"`). Ett okänt värde ger en varning, och kategorin räknas då fram ur namn och taggar som om fältet saknades.

### Bildfil

Bilden själv ingår inte i filen. `bildfil` är namnet på bildfilen som användaren lägger till i appen, så att appen kan para ihop bilden med rätt recept. Standarden:

- bara gemena `a–z`, siffror `0–9` och bindestreck `-` (inga å, ä, ö, mellanslag, versaler eller andra tecken)
- inget bindestreck först, sist eller två i rad
- filändelsen `.jpg`, `.png` eller `.webp`, och den ska motsvara bildens format
- unikt: två recept ska inte ha samma bildfil

Ett filnamn som avviker ger en varning med ett förslag i förhandsgranskningen (`Kycklinggratäng.JPEG` → `kycklinggratang.jpg`), men importen stoppas inte och filnamnet sparas som det står. Samma bildfil två gånger i importen, eller på ett annat recept i appen, ger också en varning. Fält som `bild` eller `bildUrl` ignoreras och listas som okända – appen hämtar aldrig något från nätet. Mer om bilder i `BILDER.md`.

### Ingrediensnamn

Inköpslistan summerar ingredienser med samma namn (gemener, utan extra mellanslag) från alla recept. Därför:

- **Samma vara har alltid samma namn.** ”kycklingfilé” – inte ”kycklingbröstfilé” eller ”kycklingbröst” i ett annat recept. Appen har inga synonymer: olika namn blir olika varor på listan.
- **Näringsmässigt olika varor har olika namn.** ”nötfärs 5 %” och ”nötfärs 14 %”, ”vispgrädde 40 %” och ”matlagningsgrädde 15 %”, ”fullkornspasta” och ”pasta”, ”broccoli” och ”fryst broccoli”.
- Mängd, märke och förberedelse hör inte till namnet. Förberedelsen skrivs i `anteckning`.

**Butikens avdelningar** (förslag – användaren kan byta namn och ordning i appen): Frukt och grönt, Kött och chark, Mejeri och ägg, Bröd, Skafferi, Fryst, Kryddor, Övrigt.

**Taggar** (fast lista, exakt stavning): Vardag, Helg, Meal prep, Frysvänligt. Taggarna sparas med gemener och visas med stor första bokstav. En tagg som inte står i listan tas emot, men förhandsgranskningen varnar för den. Rättens sort skrivs i `kategori`, inte som tagg. Genvägarna *Snabbt* (högst 30 minuter total tid) och *Proteinrikt* (minst 40 g protein per portion) räknas fram ur receptet och behöver inga taggar; *Meal prep* och *Helgmat* använder taggarna Meal prep och Helg. ”Frysvänlig” på receptet visas när taggen Frysvänligt finns. I appen går det att filtrera på alla taggar.

**Exempel** (påhittad källa och upphovsperson; näringen är uppskattad):

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "recept",
  "data": [
    {
      "namn": "Kycklinggratäng med potatis",
      "beskrivning": "Krämig vardagsgratäng som räcker flera dagar.",
      "kategori": "gratang",
      "portioner": 4,
      "aktivTidMin": 20,
      "totalTidMin": 60,
      "ingredienser": [
        { "namn": "kycklingfilé", "mangd": 600, "enhet": "g", "kategori": "Kött och chark" },
        { "namn": "potatis", "mangd": 800, "enhet": "g", "kategori": "Frukt och grönt", "anteckning": "tunna skivor" },
        { "namn": "gul lök", "mangd": 1, "enhet": "st", "kategori": "Frukt och grönt", "anteckning": "finhackad" },
        { "namn": "fryst broccoli", "mangd": 150, "enhet": "g", "kategori": "Fryst" },
        { "namn": "matlagningsgrädde 15 %", "mangd": 2, "enhet": "dl", "kategori": "Mejeri och ägg" },
        { "namn": "riven ost 17 %", "mangd": 100, "enhet": "g", "kategori": "Mejeri och ägg" },
        { "namn": "smör", "mangd": 1, "enhet": "tsk", "kategori": "Mejeri och ägg", "basvara": true, "anteckning": "till formen" },
        { "namn": "salt", "mangd": 1, "enhet": "tsk", "kategori": "Kryddor", "basvara": true },
        { "namn": "svartpeppar", "mangd": null, "enhet": null, "kategori": "Kryddor", "basvara": true, "anteckning": "efter smak" }
      ],
      "instruktioner": [
        "Sätt ugnen på 200 °C och smörj en form.",
        "Skär kycklingen i bitar och lägg i formen med potatis, lök och broccoli.",
        "Krydda med salt och peppar och häll över grädden.",
        "Strö över osten och baka i 40 minuter tills potatisen är mjuk."
      ],
      "naringPerPortion": { "kcal": 510, "protein": 48, "kolhydrater": 40, "fett": 16, "fiber": 5 },
      "naringsstatus": "uppskattat",
      "naringskalla": null,
      "tillagningssatt": "ugn",
      "taggar": ["Vardag", "Meal prep", "Frysvänligt"],
      "forvaring": "Kyl i upp till 3 dagar.",
      "infrysning": "Frys i portionslådor.",
      "uppvarmning": "Mikro 3–4 minuter eller ugn 150 °C i 15 minuter.",
      "alternativ": "Byt broccoli mot blomkål.",
      "kalla": "Påhittade köket",
      "upphovsperson": "Kim Exempel",
      "receptUrl": "https://example.com/kycklinggratang",
      "anpassning": "Matlagningsgrädde i stället för vispgrädde, mindre ost.",
      "bildfil": "kycklinggratang-med-potatis.jpg",
      "bildkalla": "Eget foto"
    }
  ]
}
```

## 4. Veckomeny

En veckomeny består av **tillagningar** (vad som lagas, när och hur många portioner) och **måltider** (vad som äts när). Ingredienserna till inköpslistan kommer från tillagningarna.

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `namn` | nej | text | ja | Förval ”Veckomeny” |
| `tillagningar` | nej | lista | – | Se nedan |
| `maltider` | nej | lista | – | Se nedan |
| `standardmaltider` | nej | lista | – | Se nedan |
| `recept` | nej | lista med recept | – | Nya recept i samma format som avsnitt 3. Granskas och importeras som vanliga recept. |

**Tillagning:**

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `ref` | ja | text | nej | Kort namn som måltiderna hänvisar till, t.ex. `"gratang"`. Unikt i menyn. |
| `recept` | ja | text | nej | Receptets namn. Matchas mot biblioteket och mot recept i samma import. |
| `datum` | ja | datum | nej | Dag då den lagas |
| `portioner` | ja | heltal 1–50 | nej | |
| `frys` | nej | heltal ≥ 0 | ja | Antal portioner som fryses direkt. Förval 0. |

Portioner som inte används av någon måltid och inte fryses hamnar i kylen som rester. En portion kan inte ätas före dagen den lagas.

**Måltid:**

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `datum` | ja | datum | nej | |
| `typ` | ja | text | nej | `"frukost"`, `"lunch"`, `"middag"`, `"mellanmal"` |
| `sort` | ja | text | nej | `"portion"`, `"standard"`, `"matsal"`, `"ute"`, `"okant"` |
| `tillagning` | om `portion` | text | nej | En `ref` |
| `standard` | om `standard` | text | nej | Standardmåltidens namn |
| `storlek` | nej | text | – | För matsal: `"latt"`, `"normal"`, `"stor"`. Förval `"normal"`. |
| `beskrivning` | nej | text | ja | För matsal och ute |
| `kcal` | nej | tal ≥ 0 | ja | För ute: uppskattad energi. Saknas den är näringen okänd. |

**Standardmåltid:**

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `namn` | ja | text | nej | Samma namn som måltiderna använder i `standard` |
| `typ` | nej | text | ja | Måltidstyp. Saknas den tas typen från första måltiden som använder den. |
| `beskrivning` | nej | text | ja | |
| `naring` | nej | objekt | ja | `kcal`, `protein`, `kolhydrater`, `fett`, `fiber` per gång – samma regler som receptets näring |

En standardmåltid som redan finns i appen (samma namn) ändras inte – användarens version behålls. En som saknas skapas med näringen ur listan. Saknas den i listan också skapas den utan näring och markeras *Näring saknas* i appen.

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

> **Importeras i en senare version.** Appen känner igen program i en import och visar ”Program (1) kan importeras i en senare version. Inget av det sparas nu.” Program och mål läggs in i appen under *Inställningar → Mål*. Formatet nedan är bestämt så att filer som skrivs nu fungerar då.

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `namn` | ja | text | nej | |
| `sort` | nej | text | – | `"huvud"` (förval) eller `"utmaning"` |
| `startdatum`, `slutdatum` | nej | datum | ja | `slutdatum: null` = tills vidare |
| `beskrivning` | nej | text | ja | |
| `mal` | nej | lista | – | Mål: `typ` (`vikt`, `steg`, `kcal`, `protein`, `pass`, `vana`, `annat`, krävs), `varde` eller intervallet `min`/`max` (tal eller `null`), `enhet` (text), `text` (text) |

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
        { "typ": "protein", "min": 120, "enhet": "g per dag", "text": "Minst 120 g protein per dag" },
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

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `namn` | ja | text | nej | Avgör dubbletter |
| `startdatum`, `slutdatum` | nej | datum | ja | Utan startdatum gäller programmet direkt. `slutdatum: null` = tills vidare. Ogiltigt datum → varning, `null`. |
| `pass` | ja | lista | nej | Minst ett giltigt pass |

**Pass:** `namn` (text), `typ` (`promenad`, `kroppsvikt`, `styrka`, `kondition`, `simning`, `annat`), `veckodagar` (lista med heltal 1–7), `varaktighetMin` (heltal 1–600 eller `null`), `ovningar` (lista).

**Övning:** `namn` (text, krävs), `set` (heltal 1–20), `reps` (heltal 1–500), `sekunder` (heltal 1–3600), `belastningKg` (tal 0–500). Alla utom namn får vara `null`.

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

- Ogiltiga veckodagar hoppas över med en varning; ett pass utan veckodagar sparas men läggs inte ut i veckan.
- **Simning** anges med tid (`varaktighetMin`). Längder och bassäng fylls i när passet registreras i appen; distansen räknas då fram (längder × bassäng) och sparas i km.
- Efter importen läggs passen ut som *planerade* i innevarande och nästa vecka, från importdagen.
- *Ersätt* behåller programmets id, byter ut passmallarna och tar bort kommande planerade pass från de gamla mallarna. Genomförda pass och historik rörs inte.
- Tolerant: okänd passtyp blir `annat`, tal som inte kan läsas eller ligger utanför gränserna blir `null`, och båda visas som varningar.

## 7. Dagslogg

### JSON

| Fält | Krävs | Typ | null | Kommentar |
|---|---|---|---|---|
| `datum` | ja | datum | nej | En post per datum |
| `vikt` | nej | tal 30–300 | ja | kg, morgonvikt. Utanför 30–300 → fel, raden importeras inte. |
| `steg` | nej | heltal ≥ 0 | ja | Över 100 000 → varning |
| `sovnTimmar` | nej | tal 0–24 | ja | Natten före `datum` |
| `sovnKvalitet` | nej | heltal 1–5 | ja | |
| `energi` | nej | heltal 1–5 | ja | |
| `hunger` | nej | heltal 1–5 | ja | 1 = sällan hungrig, 5 = ofta hungrig |
| `mattnad` | nej | heltal 1–5 | ja | 1 = sällan mätt, 5 = mätt efter måltiderna |
| `foljsamhet` | nej | text | ja | `"ja"`, `"delvis"`, `"nej"` – följde kostplanen |
| `kommentar` | nej | text | ja | |

> **Just nu importeras bara `vikt` och `steg`** från JSON, med samma regler som radformatet. Övriga fält visas i förhandsgranskningen som ”Importeras inte än: …” och hoppas över – inget försvinner tyst. En post som bara har sådana fält blir *fel*. Formatet för alla fält är bestämt, så att filer som skrivs nu fungerar när resten importeras.

Fullständigt exempel:

```json
{
  "format": "halsoapp",
  "version": 1,
  "typ": "dagslogg",
  "data": [
    {
      "datum": "2027-01-11",
      "vikt": 80.0,
      "steg": 6500,
      "sovnTimmar": 7.5,
      "sovnKvalitet": 4,
      "energi": 3,
      "hunger": 2,
      "mattnad": 4,
      "foljsamhet": "ja",
      "kommentar": "Promenad till jobbet."
    },
    { "datum": "2027-01-12", "vikt": null, "steg": 7200, "energi": 4 },
    { "datum": "2027-01-13", "vikt": 79.8, "sovnTimmar": 6, "foljsamhet": "delvis", "kommentar": "Sov dåligt." }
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

## 8. Validering, fel och förhandsgranskning

Inget sparas förrän användaren har sett förhandsgranskningen och tryckt **Importera**.

Importen nås från *Recept → + → Importera recept* och *Inställningar → Import och export*. Text kan klistras in, och en eller **flera filer** (`.json`, `.txt`) kan väljas på en gång. Allt som klistras in eller väljs slås ihop till en förhandsgranskning.

**Förhandsgranskningen visar fyra grupper:**

| Grupp | Betyder |
|---|---|
| Läggs till | Nytt, krockar inte med något |
| Ändras | Finns redan med andra värden. Kräver uttrycklig bekräftelse per post eller för alla. |
| Hoppas över | Exakt dubblett, eller användaren valde att hoppa över |
| Fel | Kan inte importeras. Orsaken visas. |

I appen heter grupperna *Läggs till*, *Finns redan med annat innehåll*, *Hoppas över* och *Fel – kan inte importeras*. **Varningar** (t.ex. avvikande näring eller en bildfil utanför standarden) visas vid posten men stoppar inte importen.

### Vad som händer när något är fel

Felen stannar så nära källan som möjligt. Resten av importen fungerar.

| Det som är fel | Följd |
|---|---|
| Ett kodblock går inte att läsa som JSON (efter rättningarna i avsnitt 9) | Bara det blocket hoppas över, med ett fel. Andra kodblock importeras. |
| Kuvertet har okänd `typ` | Det kuvertet hoppas över, med ett fel. |
| Kuvertet har en högre `version` än appen | Det kuvertet avvisas: ”Formatet är nyare än appen. Uppdatera appen och försök igen.” |
| Ett **recept** saknar namn, portioner, ingredienser eller instruktioner, eller har ogiltiga portioner | **Bara det receptet** hamnar under *Fel*. Övriga recept i samma fil kan importeras. |
| Ett recept har ett ogiltigt frivilligt värde (näring, tid, betyg, länk, kategori, näringsstatus, okänd enhet) | Receptet importeras. Värdet blir `null` (näringsstatus `uppskattat`) och en varning visas. |
| En ingrediens saknar namn | Receptet hamnar under *Fel*. |
| En **tillagning** i en veckomeny är ogiltig eller pekar på ett recept som inte finns | Bara den tillagningen och dess måltider blir *fel*. |
| En **måltid** i en veckomeny är ogiltig | Bara den måltiden blir *fel*. |
| Ett **träningsprogram** saknar namn eller giltiga pass | Bara det programmet blir *fel*. |
| En **dagsloggrad** är ogiltig | Bara den raden blir *fel*, med radnummer. |

### Okända fält

- **Recept och ingredienser:** fält som appen inte känner till ignoreras och listas under förhandsgranskningen: ”Okända fält ignoreras: bildUrl (2)”. Receptet importeras ändå.
- **Veckomeny, träningsprogram och dagslogg:** okända fält ignoreras utan att listas. Dagsloggens kända fält som inte importeras än nämns i en varning.
- `import-schema.json` är striktare och underkänner okända fält, så att stavfel upptäcks innan filen klistras in.

### Dubbletter

| Typ | Räknas som samma om | Val |
|---|---|---|
| Recept | Samma namn (gemener, utan extra mellanslag) som ett recept som inte är arkiverat | Hoppa över (förval), ersätt, eller importera som kopia – för alla dubbletter på en gång eller per recept. Exakt likadant innehåll hoppas över direkt. Samma namn två gånger i samma import: den andra hoppas över. |
| Dagslogg | Samma datum | Fält som är tomma i appen fylls i (*läggs till*). Fält med annat värde *ändras* bara efter bekräftelse. |
| Veckomeny | Det finns redan en måltid samma dag och måltidstyp | Ersätt eller behåll befintlig |
| Träningsprogram | Samma namn (gemener, utan extra mellanslag) som ett program som inte är arkiverat | Hoppa över (förval) eller ersätt |

### Recept: vad *Ersätt* och *Kopia* gör

*Ersätt* skriver över receptets innehåll men behåller receptet (samma id):

| Del | Vid Ersätt |
|---|---|
| Bilden | Behålls (den hör till receptets id) |
| Betyg, favorit, egna anteckningar | Behålls. Har receptet inget betyg eller inga anteckningar används importens. |
| `bildfil`, `bildkalla`, `kategori` | Importens värde om det finns, annars behålls det gamla |
| Övriga fält (näring, ingredienser, källor, näringsstatus …) | Importens värden |
| **Planerade tillagningar** som inte är lagade | Får receptets nya namn och näring – och därmed de planerade måltiderna. Förhandsgranskningen visar hur många: ”Vid Ersätt: 2 planerade tillagningar (3 måltider) får de nya värdena.” |
| **Lagade tillagningar, ätna måltider och dagsloggar** | Ändras aldrig. En lagad tillagning har låsta värden, och en måltid som bekräftas markerar alltid sin tillagning som lagad. |
| Händelseloggen | En händelse för importen och en per ersatt recept: ”Ersatt vid import: Kycklinggratäng (ändrat: näring, ingredienser). 2 planerade tillagningar fick nya värden.” Den syns i veckorapporten. |

- *Kopia* importerar receptet som ett nytt recept med namnet ”X (2)” (eller nästa lediga nummer).
- Förhandsgranskningen visar vilka fält som skiljer. Användarens egna fält räknas inte som skillnad, och inte heller `bildfil`, `bildkalla` och `kategori` när importen saknar dem.

### Rimlighetskontroll av näring (recept och standardmåltider)

- Beräknat: `4 × protein + 4 × kolhydrater + 9 × fett + 2 × fiber`.
- Avviker `kcal` mer än 15 % från det beräknade visas en varning: ”Angivet 650 kcal, beräknat 500 kcal (+30 %)”.
- Saknas något av värdena visas ”Näringen kan inte kontrolleras – något värde saknas.” Saknas alla värden visas i stället ”Näring saknas och sparas som okänd.” Importen stoppas aldrig av detta.

### Rimliga intervall (utanför → varning)

`vikt` utanför 30–300 kg är ett *fel*: raden importeras inte. Samma gräns gäller när vikten skrivs in i appen.

| Fält | Intervall |
|---|---|
| `steg` | 0–100 000 |
| `sovnTimmar` | 0–24 |
| Skalor | 1–5 (utanför → fel) |
| `portioner` | 1–50 |
| `datum` | Giltigt datum. Framtida datum i dagslogg → varning. |

### Veckomeny

Ett recept som inte finns i biblioteket eller i samma import ger *fel* för den tillagningen och dess måltider. Ett recept som bara finns i samma import importeras först, i receptdelen av förhandsgranskningen; sedan kan veckomenyn importeras. En standardmåltid som inte finns skapas – med näringen ur `standardmaltider` om den finns där, annars utan näring. En standardmåltid som redan finns ändras aldrig. Fler måltider (plus frysportioner) på en tillagning än den har portioner ger *fel*. Två måltider på samma dag och måltidstyp ger *fel* för den andra. En måltid som redan är registrerad (genomförd eller ej äten) rörs aldrig. En tillagning av samma recept samma dag som redan finns *hoppas över*, med sina måltider – så blir det inga dubbla ingredienser om samma meny importeras två gånger. Matsalsvärden kopieras från inställningarna. Importen kan ångras direkt efteråt.

## 9. Tolerant tolkning

Text som klistras in från en AI-chatt innehåller ofta mer än JSON. Appen gör så här, i ordning:

1. Finns kodblock (```` ```json ... ``` ```` eller ```` ``` ... ``` ````) används innehållet i varje block. Text utanför kodblocken som innehåller `{` eller `[` prövas också: går den att läsa tas den med och en varning säger ”Text utanför kodblocken lästes också”. Annars varnar appen: ”Det finns text utanför kodblocken som inte lästes”. Vanlig text runt blocken påverkar inget.
2. Annars används texten från första `{` eller `[` till motsvarande sista `}` eller `]`.
3. Går det inte att tolka görs försiktiga rättningar: typografiska citattecken (`” “`) blir raka, avslutande kommatecken före `}` och `]` tas bort. Rättningarna visas.
4. Ser texten ut som radformatet tolkas den som dagslogg.
5. Saknas kuvertet gissar appen typen: objekt med `ingredienser` är recept, objekt med `datum` och `vikt` eller `steg` är dagslogg. En varning visas.

**Tal och enheter**

- `"80,5"`, `"6 500"` och `"80.5"` accepteras som tal.
- Enhetssynonymer: gram, gr → g; kilo, kilogram → kg; milliliter → ml; deciliter → dl; liter → l; matsked(ar) → msk; tesked(ar) → tsk; kryddmått → krm; styck, stycken, st., stk → st. `cl` och centiliter räknas om till ml (× 10) med en notis.
- Okänd enhet: ingrediensen importeras med `mangd: null`, originaltexten läggs i `anteckning` och en varning visas. Enheten gissas aldrig tyst.

## 10. Måttenheter och inköpslistan

Inköpslistan räknas fram från planerade tillagningar. Exakt vad den gör med enheterna:

| Enhet i receptet | Grupp | Räknas om till |
|---|---|---|
| `g`, `kg` | vikt | g (kg × 1 000) |
| `ml`, `dl`, `l`, `msk`, `tsk`, `krm` | volym | ml: dl × 100, l × 1 000, msk × 15, tsk × 5, krm × 1 |
| `st` | styck | antal, för sig |
| ingen enhet | utan enhet | antal, för sig |
| `mangd: null` | – | ”efter behov”, aldrig 0 |

- Ingredienser med samma namn (gemener, utan extra mellanslag) summeras **inom samma grupp**.
- Olika grupper slås aldrig ihop. Samma vara i st och g visas på samma rad: ”2 st + 150 g”.
- **Ingen omräkning mellan styck och vikt, eller mellan volym och vikt.** Appen har inga omräkningsvärden (t.ex. vikt per lök eller densitet för mjöl). Skriv därför samma vara med samma enhet i alla recept om den ska summeras.
- Visning: 1 000 g eller mer som kg. Volymer visas i köksmått: 1 000 ml eller mer som l, 50 ml eller mer som dl, 15 ml eller mer som msk, 5 ml eller mer som tsk, annars krm. Skedmått avrundas till halva.

## 11. JSON-schemat

`docs/import-schema.json` är ett JSON Schema (draft 2020-12) för hela formatet: kuvertet och alla fem typer. AI-coachen (eller ett verktyg) kan kontrollera en fil mot det innan den klistras in.

- Schemat beskriver den **rena formen**: tal som JSON-tal, enheter och kategorier exakt, inga okända fält. Appen är mer tolerant (avsnitt 9), men en fil som följer schemat importeras utan varningar om formatet.
- Schemat kan inte kontrollera allt: dubbletter, att bildfilen är unik, att recept i en veckomeny finns och att näringen går ihop kontrolleras av appen i förhandsgranskningen.
- Appens tester kontrollerar att alla JSON-exempel i den här filen och i `AI-INSTRUKTION.md` följer schemat, och att receptfälten i schemat är desamma som appen läser.

## 12. Versioner

- `version` höjs bara när ett ändrat format skulle tolkas fel av en äldre app.
- Nya **valfria** fält kräver ingen ny version. Fälten för källor, kategori, bildfil och näringsstatus (fas 7d) är valfria; en äldre app listar dem som okända och importerar receptet ändå.
- En import med högre version än appen förstår avvisas: ”Formatet är nyare än appen. Uppdatera appen och försök igen.”
- När version 2 införs kan appen fortfarande läsa version 1.
