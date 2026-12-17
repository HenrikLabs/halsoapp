# Bilder till recepten

> Hur receptbilder namnges, matchas, komprimeras, ersätts och sparas. Gäller från fas 7d (version 0.9.0).
> Bilderna är användarens egna och ligger bara i telefonen. Repot innehåller inga bilder från receptsidor, inte heller som exempel.

## 1. Kort

- Ett recept har högst **en bild**.
- Bilden läggs till i appen: på receptet (⋮ → *Lägg till bild* eller *Byt bild*) eller många på en gång under *Recept → ⋮ → Lägg till bilder*.
- Receptfilen från AI-coachen innehåller ingen bild, bara **namnet på bildfilen** (`bildfil`) och var bilden kommer ifrån (`bildkalla`).
- Bilden **komprimeras** i telefonen, sparas i appens databas och **följer med i säkerhetskopian**.
- Appen hämtar **aldrig** något från nätet. En bild finns kvar även om sidan den kom ifrån försvinner.

## 2. Fälten på receptet

| Fält | Typ | Kommentar |
|---|---|---|
| `bildfil` | text eller `null` | Exakt filnamn på receptets bild, t.ex. `kycklinggratang.jpg`. Används för att para ihop bilden med receptet. |
| `bildkalla` | text eller `null` | Var bilden kommer ifrån, t.ex. `Eget foto`. |

Båda syns under *Bra att veta* i receptet och kan ändras under *Redigera*.

## 3. Standard för filnamnet

| Regel | Rätt | Fel |
|---|---|---|
| Bara gemena bokstäver `a–z` | `kycklinggratang.jpg` | `Kycklinggratang.jpg` |
| Inga å, ä, ö eller andra accenter | `kottbullar.jpg` | `köttbullar.jpg` |
| Siffror `0–9` går bra | `pasta-2.jpg` | |
| Bindestreck mellan ord, inga mellanslag eller understreck | `chili-con-carne.jpg` | `chili con carne.jpg`, `chili_con_carne.jpg` |
| Inget bindestreck först, sist eller två i rad | `ort-ostpaj.png` | `-ostpaj.png`, `ort--ostpaj.png` |
| Inga andra tecken | `pizza-skinka.webp` | `pizza&skinka!.webp` |
| Filändelse `.jpg`, `.png` eller `.webp` | `gryta.jpg` | `gryta.jpeg`, `gryta.JPG`, `gryta.heic`, `gryta` |
| Ändelsen motsvarar formatet | en JPEG-bild heter `.jpg` | en JPEG-bild som heter `.png` |
| Unikt | ett filnamn per recept | två recept med `gryta.jpg` |

Som reguljärt uttryck: `^[a-z0-9]+(-[a-z0-9]+)*\.(jpg|png|webp)$`.

**Så görs ett filnamn av receptets namn:** gemener, å och ä → a, ö → o, é → e (och andra accenter bort), ø → o, æ → ae, allt annat än bokstäver och siffror → bindestreck, dubbla bindestreck slås ihop. ”Kycklinggratäng med potatis” → `kycklinggratang-med-potatis.jpg`. ”Ört- & ostpaj!” → `ort-ostpaj.jpg`.

**Varningar, inga stopp.** Ett filnamn som avviker från standarden ger en varning med ett förslag, men stoppar aldrig något:

- i förhandsgranskningen när recept importeras (”Bildfilen ”Kycklinggratäng.JPEG” får bara innehålla a–z, 0–9 och bindestreck, med gemener. Förslag: kycklinggratang.jpg.”), och om samma bildfil används av ett annat recept eller två gånger i importen,
- vid filen i *Lägg till bilder* om filens namn avviker eller om ändelsen inte stämmer med bildens format (”Filen är JPG men slutar på .png.”),
- under fältet *Bildfil* när receptet redigeras.

## 4. Så matchas bilder mot recept (Lägg till bilder)

Appen läser filnamnen och föreslår ett recept för varje bild. Du ser förslagen och kan ändra dem innan något sparas. Bara recept som inte är arkiverade är med.

### Steg 1: bildfil

Filnamnet jämförs med recepten `bildfil`:

1. Mappen tas bort (`Bilder/kycklinggratang.jpg` → `kycklinggratang.jpg`) och **versaler spelar ingen roll**.
2. **Exakt samma filnamn** → säker träff: *Samma bildfil*.
3. Annars jämförs namnet **utan filändelse** och utan ett avslutande `(1)`, `(2)` … (som telefonen lägger till på kopior). Samma namn → också säker träff, med en notis: ”Receptets bildfil är kycklinggratang.jpg – filen heter kycklinggratang.webp.”
4. Har **två recept samma bildfil** visas *Flera möjliga – välj*.

Steg 1 jämför tecken för tecken. Å, ä, ö, mellanslag och specialtecken görs **inte** om här – därför ska bildfilen följa standarden.

### Steg 2: receptets namn (reserv)

Ger bildfilen ingen träff jämförs filnamnet med receptens namn, på ett förlåtande sätt:

1. **Rensning av filnamnet:** mappen och filändelsen tas bort. `(1)`, ”kopia” och ”copy” tas bort, liksom inledande `IMG`, `image`, `bild`, `foto`, `photo`, `PXL`, `screenshot` och `skärmbild`.
2. **Sökform**, för både filnamn och receptnamn: gemener; å, ä → a, ö → o, é → e och andra accenter bort; ø → o, æ → ae; **allt som inte är a–z eller 0–9 blir mellanslag** – bindestreck, understreck, punkter, `&`, `!` och så vidare. Ord som bara är siffror tas bort från filnamnet (`IMG_20270110_chili.jpg` → `chili`).
3. **Poäng** (det högsta vinner):

| Villkor (jämfört utan mellanslag) | Poäng | Visas som |
|---|---|---|
| Samma namn: `chili-con-carne.jpg` ↔ ”Chili con carne”, `kycklinggratang.jpg` ↔ ”Kycklinggratäng” | 1 | Samma namn (säker) |
| Receptnamnet börjar med filnamnet (minst 4 tecken) | 0,9 | Förslag – kontrollera |
| Filnamnet innehåller receptnamnet (receptnamnet minst 5 tecken) | 0,85 | Förslag – kontrollera |
| Receptnamnet innehåller filnamnet (filnamnet minst 5 tecken) | 0,8 | Förslag – kontrollera |
| Minst hälften av orden (3 tecken eller längre) är gemensamma | upp till 0,75 | Förslag – kontrollera |

4. Ligger de två bästa recepten inom 0,05 poäng från varandra visas *Flera möjliga – välj*. Ingen träff ger *Ingen träff – välj eller hoppa över*.
5. Matchar två bilder samma recept väljs bara den första. Två valda bilder till samma recept måste väljas bort innan något sparas.
6. **Förval (från 0.13.0):** bara en säker träff till ett recept som saknar foto är förvald. Ett förslag, flera möjliga, en andra fil till samma recept och en bild som skulle ersätta ett befintligt foto kräver att du själv bockar i. Raden visar då receptets nuvarande bild och hela filnamnet. Ett recept som väljs för hand kopplas utan att filen byter namn; `bildfil` på receptet ändras inte.

Det betyder att `Kycklinggratäng.JPG`, `kycklinggratang.jpg`, `KYCKLINGGRATÄNG.png` och `kyckling-gratang.webp` alla hittar ”Kycklinggratäng” i steg 2 – men bara en fil enligt standarden är säker i steg 1 även när två recept har nästan samma namn.

## 5. Format och storlek

| | |
|---|---|
| **Säkert stöd** | JPEG (`.jpg`), PNG (`.png`) och WebP (`.webp`) |
| **Fungerar ofta** | Andra format som Chrome kan visa, t.ex. GIF (första bilden) och AVIF |
| **Fungerar oftast inte** | HEIC/HEIF (iPhone-format). Appen säger då ”Bilden kunde inte läsas. Välj en bild i JPEG-, PNG- eller WebP-format.” |
| **Storlek in** | Ingen gräns i appen. Vanliga mobilfoton (3–10 MB, 12–50 megapixlar) går bra. Mycket stora filer kan ta några sekunder eller ta slut på telefonens minne. |
| **Bildens riktning** | Följer bildens EXIF-orientering, så att stående foton blir stående. |

## 6. Komprimering

Bilden görs om i telefonen innan den sparas:

| | Bild i receptet | Miniatyr i listan |
|---|---|---|
| Längsta sida | 720 px | 160 px |
| Format | WebP, kvalitet 0,6 | WebP, kvalitet 0,6 |
| Reserv om WebP saknas | JPEG, kvalitet 0,7 | JPEG, kvalitet 0,7 |
| Ungefärlig storlek | 30–60 kB | cirka 5 kB |

- Proportionerna behålls. En bild som redan är mindre förstoras aldrig.
- Originalfilen sparas inte, bara filnamnet (i `receptbild.kallfil`). 60 recept med bild tar cirka 3–4 MB.
- *Inställningar → Lagring* visar antal bilder och hur mycket de tar.

## 7. Ersätta och ta bort

- **Ersätta:** lägg till en ny bild på receptet (eller via *Lägg till bilder*, där raden visar nuvarande bild och ”ersätter nuvarande bild” när du har bockat i). Den nya bilden skriver över den gamla – det finns aldrig två. När bilden lades till första gången står kvar.
- **Ta bort:** ⋮ → *Ta bort bilden*, med Ångra.
- **Recept som ersätts vid import** behåller sin bild, eftersom bilden hör till receptets id. `bildfil` och `bildkalla` behålls om importen saknar dem.
- **Duplicera** kopierar bilden. **Arkivera** behåller den.

## 8. Säkerhetskopia och offline

- Bilden sparas som text (en data-URL, `data:image/webp;base64,…`) i appens databas, tabellerna `receptbild` och `receptminiatyr`. Den följer därför med oförändrad i säkerhetskopian och återställs med den.
- Säkerhetskopian kan sparas **utan bilder** (från 0.12.0) när den ska vara liten. Då behåller en återställning appens bilder för de recept som finns i kopian. Se `DATAMODELL.md`, avsnittet Säkerhetskopia.
- Appen sparar aldrig en länk till en bild på nätet och hämtar aldrig något. En bild finns kvar även om originalsidan försvinner, och även i flygplansläge.
- Fält som `bild` eller `bildUrl` i en importfil ignoreras och listas som okända.
- Länken till originalreceptet (`receptUrl`) öppnas bara när du trycker på *Originalet ↗*, i webbläsaren. Appen hämtar inget från den.

Allt ovan är testat i `src/recept/receptdata.test.ts` (filnamn och matchning), `src/recept/bildkomprimering.test.ts` (komprimering), `src/db/recept.test.ts` (ersätta, ingen hämtning från nätet) och `src/sakerhetskopia/sakerhetskopia.test.ts` (säkerhetskopia).
