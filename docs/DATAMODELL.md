# Datamodell

> Fas 1. Grunden för databasen (IndexedDB via Dexie). Fältnamnen här är desamma som i koden och i `IMPORTFORMAT.md`.

## 1. Grundregler

- **Namn i koden** skrivs i camelCase utan å, ä och ö (`naringPerPortion`, `sovnTimmar`). Text som användaren ser är på svenska med å, ä och ö.
- **Saknat värde är `null`** – okänt. Aldrig `0`, aldrig ”inte genomfört”. Ett fält som inte finns tolkas också som `null`.
- **Kalenderdag** är text `YYYY-MM-DD` i telefonens lokala tid. Skapas från lokala datumdelar, aldrig med `toISOString()`.
- **Tidpunkt** (när något skapades eller ändrades) är ISO 8601 med tidszon, t.ex. `2027-01-11T07:12:00+01:00`. Används aldrig för att avgöra vilken dag något hör till.
- **Vecka** enligt ISO 8601, måndag först. Räknas fram från datum, sparas aldrig.
- **ID** är UUID-text (`crypto.randomUUID()`). Dagsloggen använder datumet som nyckel.
- **Alla tabeller** har `skapad` och `andrad` (tidpunkter).
- **Inget som historiken bygger på raderas.** Recept, program, vanor och standardmåltider **arkiveras** (`arkiverad: true`). Bara sådant utan historik (egen vara, framtida plan) raderas på riktigt.
- **Enheter:** vikt i kg, längd och mått i cm, tid i minuter, energi i kcal, makron i gram.

## 2. Värdestatus

```ts
type Vardestatus = 'uppmatt' | 'uppskattat' | 'planerat' | 'prognos'
```

Statusen följer av var värdet kommer ifrån, så den lagras bara där den kan variera:

| Värde | Status |
|---|---|
| Vikt, kroppsmått, testresultat | Alltid *uppmätt* |
| Steg | *uppmätt* som standard, kan sättas till *uppskattat* (`stegStatus`) |
| Näring i recept och standardmåltider | Alltid *uppskattat* (visas med ≈). Receptets `naringsstatus` säger hur säker uppskattningen är, se *Recept*. |
| Matsal | Alltid *uppskattat* (värden från inställningarna). Tomt värde = saknas. |
| Äts ute | *uppskattat* om kcal angetts, annars saknas |
| Måltid eller pass som inte bekräftats | *planerat* |
| Trendlinje framåt | *prognos* (räknas fram, sparas inte) |

## 3. Entiteter

### Profil (en rad)

| Fält | Typ | Kommentar |
|---|---|---|
| `id` | `'profil'` | |
| `langdCm` | number \| null | |
| `fodelsear` | number \| null | |
| `kon` | `'man' \| 'kvinna'` \| null | Frivilligt. Används bara för förbränningens startvärde (schemaversion 7). |
| `matsal` | `{ latt, normal, stor }`, var och en `{ kcal, protein }` med number \| null | Egna uppskattningar, ändras i inställningarna. Startvärden: lätt 500 kcal / 30 g, normal 700 / 40, stor 900 / 50. `null` = saknas. |
| `sondagsdag` | 1–7 | Dag för söndagsgenomgången, ISO (7 = söndag). |
| `kylHallbarhetDagar` | number | Förval 3. Ger påminnelse om kylportioner. |

### Program

Både huvudprogram och utmaningar. Huvudprogram får inte överlappa varandra; utmaningar får överlappa allt.

| Fält | Typ | Kommentar |
|---|---|---|
| `id` | string | |
| `sort` | `'huvud' \| 'utmaning'` | |
| `typ` | `'viktnedgang' \| 'stabilisering' \| 'annat'` \| null | Styr insikterna. Migreringen gav huvudprogram `'viktnedgang'` (schemaversion 7). |
| `stabiliseringsbandKg` | number \| null | ± kg kring målvikten vid stabilisering, förval 1,5 (schemaversion 7). |
| `namn` | string | |
| `beskrivning` | string \| null | |
| `startdatum` | datum \| null | |
| `slutdatum` | datum \| null | `null` = tills vidare |
| `mal` | `Mal[]` | |
| `vanaId` | string \| null | Utmaning kopplad till en vana |
| `arkiverad` | boolean | |

**Mal:** `{ id, typ: 'vikt' | 'steg' | 'kcal' | 'protein' | 'pass' | 'vana' | 'annat', varde: number | null, min: number | null, max: number | null, fran: Datum | null, enhet: string | null, text: string }`. `varde` är ett enskilt målvärde, `min`/`max` ett intervall (bara `min` = minst, bara `max` = högst). `fran` = dagen målet gäller från; `null` = sedan programmets start. Ett nytt mål av samma typ ersätter det gamla från sin dag, så gamla veckor behåller sitt mål (schemaversion 4).
Ändras ett mål sparas en händelse (se *Händelse*) så att rapporten kan visa vad som ändrats.
Målvikten är ett mål med `typ: 'vikt'` och `varde` i kg, med samma historik. Energimål kan ha `fran` i framtiden: en upptrappning vid stabilisering sparas som kommande steg. Ändras energimålet för hand tas de kommande stegen bort.

### Förslag (schemaversion 7, `'id, datum, status'`)

Förslag från insikterna. Skapas bara i söndagsgenomgången.

| Fält | Typ | Kommentar |
|---|---|---|
| `id` | string | |
| `datum` | datum | Dagen förslaget skapades |
| `sort` | `'starta_stabilisering' \| 'datakvalitet' \| 'foljsamhet' \| 'aktivitet' \| 'intag' \| 'oka_intag'` | |
| `status` | `'aktivt' \| 'paminn' \| 'godkant' \| 'avbojt' \| 'inaktuellt'` | Tips som besvaras med Uppfattat får `godkant` utan `andring`. |
| `paminnFran` | datum \| null | Påminn nästa vecka: visas igen från den dagen |
| `besvarad` | datum \| null | |
| `rubrik`, `text` | string | Texten som visades |
| `underlag` | string[] | ”Därför föreslås detta”, med siffrorna |
| `andring` | `{ programId, kcalFore, steg: { fran, kcal: { min, max } }[] }` \| null | Ändringen av energimålet. Proteinet ändras aldrig. |
| `taktFore` | `{ kgPerVecka, lag, hog }` \| null | Takten när förslaget skapades |
| `utvardering` | `{ datum, text, underlagSvagt, taktEfter }` \| null | 21 dagar efter godkännandet, en gång |

### Dagslogg (nyckel: `datum`)

| Fält | Typ | Kommentar |
|---|---|---|
| `datum` | datum | |
| `vikt` | number \| null | kg, morgonvikt |
| `steg` | number \| null | |
| `stegStatus` | `'uppmatt' \| 'uppskattat'` | |
| `sovnTimmar` | number \| null | Natten före `datum` |
| `sovnKvalitet` | 1–5 \| null | |
| `energi` | 1–5 \| null | |
| `hunger` | 1–5 \| null | 1 = sällan hungrig, 5 = ofta hungrig |
| `mattnad` | 1–5 \| null | 1 = sällan mätt, 5 = mätt efter måltiderna |
| `foljsamhet` | `'ja' \| 'delvis' \| 'nej'` \| null | Följde kostplanen |
| `kommentar` | string \| null | |

### Kroppsmått

`{ id, datum, typ: 'midja' | 'hoft' | 'brost' | 'lar' | 'overarm' | 'annat', namn: string | null, cm: number }`

### Recept

| Fält | Typ | Kommentar |
|---|---|---|
| `id` | string | |
| `namn` | string | |
| `beskrivning` | string \| null | |
| `portioner` | number | Antal portioner som mängderna gäller |
| `ingredienser` | `Ingrediens[]` | För hela receptet |
| `instruktioner` | string[] | Ett steg per rad |
| `aktivTidMin`, `totalTidMin` | number \| null | |
| `naringPerPortion` | `Naring` | Alltid *uppskattat* |
| `tillagningssatt` | string \| null | t.ex. ”ugn”, ”gryta” |
| `forvaring`, `infrysning`, `uppvarmning` | string \| null | |
| `alternativ` | string \| null | Alternativa ingredienser |
| `taggar` | string[] | |
| `anteckningar` | string \| null | Egna |
| `betyg` | 1–5 \| null | |
| `favorit` | boolean | |
| `kalla` | string \| null | Receptets källa: webbplats, bok, ”AI-coach”, ”Egen”. Före schemaversion 8 även näringens källa (se migreringen). |
| `upphovsperson` | string \| null | Den som skrev originalreceptet (schemaversion 8) |
| `receptUrl` | string \| null | Länk till originalet, bara `http`/`https`. Öppnas i webbläsaren när användaren trycker; appen hämtar aldrig något (schemaversion 8). |
| `naringskalla` | string \| null | Var näringsvärdena kommer ifrån, t.ex. ”Matvaretabellen” (schemaversion 8) |
| `anpassning` | string \| null | Vad som ändrats från originalet (schemaversion 8) |
| `kategori` | `Receptkategori` \| null | `null` = räknas fram ur namn, taggar och tillagningssätt (schemaversion 8) |
| `bildfil` | string \| null | Exakt filnamn på receptets bild. Standard och matchning i `BILDER.md` (schemaversion 8). |
| `bildkalla` | string \| null | Var bilden kommer ifrån (schemaversion 8) |
| `naringsstatus` | `'uppskattat' \| 'beraknat' \| 'kontrollerat'` | Förval `'uppskattat'` (schemaversion 8) |
| `arExempel` | boolean | Exempeldata som kan tas bort |
| `arkiverad` | boolean | |

**Receptkategori:** `'pasta' | 'gryta' | 'gratang' | 'ugnsratt' | 'soppa' | 'sallad' | 'tacos' | 'pizza' | 'frukost' | 'ovrigt'`. Gratäng ritas med ugnsrättens symbol tills designrunda 4. Utan vald kategori räknas symbolen fram som förut (`src/recept/kategori.ts`).

**Näringsstatus:** *uppskattat* = helheten uppskattad. *beraknat* = alla ingredienser näringsberäknade från en näringsdatabas. *kontrollerat* = beräkningen och receptet granskade av användaren. Näringen är ändå en uppskattning och visas alltid med ≈.

**Provlagat** (räknas fram, sparas inte): antal tillagningar av receptet med status *lagad*. Visas som ”Provlagat 3 gånger” och kan filtreras på.

**Ingrediens:** `{ namn: string, mangd: number | null, enhet: Enhet | null, kategori: string | null, basvara: boolean, anteckning: string | null }`
`mangd: null` betyder ”efter smak” eller okänd mängd.

**Enhet:** `'g' | 'kg' | 'ml' | 'dl' | 'l' | 'msk' | 'tsk' | 'krm' | 'st'`

**Naring:** `{ kcal, protein, kolhydrater, fett, fiber }`, var och en number \| null.

### Receptbild och receptminiatyr (från schemaversion 2)

Bilden ligger i två tabeller så att receptlistan bara behöver läsa de små miniatyrerna.

| Tabell | Nyckel | Fält |
|---|---|---|
| `receptbild` | `receptId` | `bild` (data-URL, WebP eller JPEG, längsta sida 720 px), `bredd`, `hojd`, `bytes`, `kallfil` (filnamnet, eller null), `skapad`, `andrad` |
| `receptminiatyr` | `receptId` | `bild` (data-URL, längsta sida 160 px), `bytes`, `skapad`, `andrad` |

`bytes` är bildens egen storlek. Före version 0.12.0 sparade miniatyren bildens och miniatyrens storlek tillsammans, så *Lagring* räknar storleken ur själva bilddatan i båda tabellerna.

- Högst en bild per recept. En ny bild ersätter den gamla.
- Bilden sparas som text (data-URL) och följer därför med oförändrad i säkerhetskopian.
- Duplicera kopierar bilden. Arkivera behåller den. Ett recept som ersätts vid import behåller den (samma id).
- Filnamn, matchning, format, komprimering och säkerhetskopia: se `BILDER.md`.

### Tillagning

Ett tillfälle då ett recept lagas. Ingredienserna räknas här – en gång.

| Fält | Typ | Kommentar |
|---|---|---|
| `id` | string | |
| `receptId` | string | |
| `receptNamn` | string | Kopia, så att historiken stämmer även om receptet ändras |
| `naringPerPortion` | `Naring` | Kopia. Följer receptet medan tillagningen är planerad, låses när den är lagad. |
| `datum` | datum | Planerad dag |
| `portioner` | number | |
| `status` | `'planerad' \| 'lagad' \| 'struken'` | |
| `lagadDatum` | datum \| null | |
| `betyg` | 1–5 \| null | ”Hur blev den?” efter lagning. Receptets betyg blir det senaste. (Schemaversion 6.) |
| `betygAnteckning` | string \| null | Valfri anteckning. Läggs också till med datum i receptets anteckningar. (Schemaversion 6.) |

### Portion

En rad per portion. Skapas när tillagningen planeras.

| Fält | Typ | Kommentar |
|---|---|---|
| `id` | string | |
| `tillagningId` | string | |
| `plats` | `'kyl' \| 'frys'` | |
| `status` | `'kommande' \| 'tillganglig' \| 'uppaten' \| 'kastad'` | *kommande* tills tillagningen är lagad |
| `frystDatum` | datum \| null | |
| `tinadDatum` | datum \| null | Dagen portionen togs ur frysen. Kylhållbarheten räknas därifrån. (Schemaversion 3.) |

En portion är kopplad till högst en måltid som är planerad eller genomförd (via `Maltid.innehall.portionId`, med index från schemaversion 3). En måltid som *inte åts* släpper portionen. Portioner utan måltid är rester i kyl eller frys.

### Måltid

| Fält | Typ | Kommentar |
|---|---|---|
| `id` | string | |
| `datum` | datum | |
| `typ` | `'frukost' \| 'lunch' \| 'middag' \| 'mellanmal'` | |
| `innehall` | se nedan | |
| `status` | `'planerad' \| 'genomford' \| 'ej_aten'` | *ej_aten* bara om användaren säger det |
| `planerat` | innehåll \| null | Det som var planerat när användaren valde *Åt något annat*. `null` = inget avsteg. (Schemaversion 3.) |
| `portionsstorlek` | number | 0,75 / 1 / 1,25 / 1,5. Näringen för portioner och egna måltider räknas × storleken. Ingredienserna påverkas inte. (Schemaversion 6.) |

**Innehåll** – ett av:

- `{ sort: 'portion', portionId }`
- `{ sort: 'standard', standardmaltidId, naring: Naring | null }` – `naring` är låsta värden för just den måltiden, satta när en egen måltid fick nya värden *från i dag*. `null` = den egna måltidens värden gäller. (Schemaversion 6.)
- `{ sort: 'matsal', storlek: 'latt' | 'normal' | 'stor', beskrivning: string | null, kcal: number | null, protein: number | null }` – kcal och protein kopieras från inställningarna när måltiden skapas och låses när den är genomförd. Beskrivningen följer med i veckorapporten.
- `{ sort: 'ute', beskrivning: string | null, kcal: number | null }`
- `{ sort: 'okant' }`

### Standardmåltid

`{ id, namn, typ (måltidstyp), beskrivning, naring: Naring, arkiverad }` – t.ex. en återkommande frukost. Heter *Mina måltider* i gränssnittet.

### Extra och alkohol (schemaversion 6)

`extra`: `{ id, datum, sort, storlek, dryck, antal, kcal, standardglas, text }`

| Fält | Kommentar |
|---|---|
| `sort` | `'snacks' \| 'efterratt' \| 'dryck' \| 'annat' \| 'alkohol'` |
| `storlek` | `'liten' \| 'mellan' \| 'stor'`, `null` för alkohol |
| `dryck` | `'ol33' \| 'ol50' \| 'vin' \| 'drink' \| 'sprit'`, `null` för annat än alkohol |
| `antal` | Antal drycker. Samma dryck samma dag ökar antalet. 1 för annat. |
| `kcal`, `standardglas` | **Totalt för posten**, sparat när den registreras. Ändrade inställningar skriver aldrig om historiken. Alltid uppskattat. Ett standardglas = 12 g alkohol. |
| `text` | Valfri, t.ex. ”chips”. |

Extra och alkohol ingår i energin men aldrig i proteinet.

### Markerade dagar (schemaversion 6)

`dagstagg`: `{ id, typ, fran, till, text }` – `typ` är `'sjuk' | 'resa' | 'fest' | 'hard_traning' | 'dalig_somn' | 'salt_mat' | 'annat'`. En period från–till. Markeringar av samma typ som ligger intill eller överlappar slås ihop (”annat” bara med samma text). Om en markering räknas bort från analysen står i meta `taggregler`.

### Datakvalitet per dag (beräknas, sparas inte)

- **Komplett:** vikt finns och intaget är komplett.
- **Intaget komplett:** frukost, lunch och middag finns, och alla dagens måltider (även mellanmål) är bekräftade med näring eller *åts inte* (räknas som känt: 0 kcal). Extra och alkohol är frivilliga.
- **Delvis:** något saknas.
- **Bortraknad:** dagen har en markering som räknas bort.
- Framtida dagar har ingen status.

### Inköp

| Tabell | Innehåll |
|---|---|
| `inkopsperiod` (en rad) | `fran`, `till` – den aktiva listans period. Förval: i dag till och med nästa söndag. En annan period kan visas med `#/handla/<från>/<till>` utan att den här ändras. |
| `inkopsstatus` | Per varunyckel: `avbockad`, `finnsHemma` och `bekraftat` (0.16.0, inget index, ingen ny schemaversion). Varunyckel = normaliserat namn (en rad per vara, även när den har flera enhetsgrupper). `bekraftat` är mängden som bekräftades per källa – tillagningens id, eller `aterkommande:<måndag>` för återkommande varor (veckan som perioden slutar i): `{ mangder: { vikt?, volym?, st?, utan? }, efterBehov, hemma }`. `avbockad` och `finnsHemma` hålls i takt med den för äldre appversioner. Saknas `bekraftat` (poster från före 0.16.0) är mängden okänd. Saknas raden är varan varken avbockad eller hemma. |
| `egenVara` | `{ id, text, kategori, avbockad }` – tas bort av *Börja om* när den är avbockad |
| `aterkommandeVara` | `{ id, namn, mangd, enhet, kategori, aktiv }` – läggs till varje lista |
| `basvara` | Namn som hamnar under ”Kolla hemma”. Jämförs normaliserat. |
| `kategori` | `{ id, namn, ordning }` – butikens ordning |
| `varukategori` | Normaliserat namn → kategori-id. Sparas när användaren flyttar en vara. |

Själva listan sparas inte – den räknas fram (se avsnitt 5).

### Träning

| Tabell | Innehåll |
|---|---|
| `traningsprogram` | `{ id, namn, startdatum, slutdatum, pass: Passmall[], arkiverad }` |
| `Passmall` | `{ id, namn, typ, veckodagar: number[] (ISO 1–7), varaktighetMin, ovningar: Ovning[] }` |
| `pass` | `{ id, datum, typ, namn, status: 'planerad' \| 'genomford' \| 'ej_genomford', varaktighetMin, distansKm, anstrangning (1–5), ovningar: Ovning[], passmallId, anteckning, simning, kalla }` |
| `Simning` | `{ langder, bassangM }` – bara för simpass (schemaversion 5). Distansen räknas fram (längder × bassäng) och sparas också i `distansKm`, så att alla typer har en distanskolumn. |
| `Ovning` | `{ namn, set, reps, sekunder, belastningKg }` – alla utom namn kan vara `null` |
| `fysisktTest` | `{ id, datum, typ, namn, varde, enhet }` |

Passtyper: `'promenad' | 'kroppsvikt' | 'styrka' | 'kondition' | 'simning' | 'annat'`.
`kalla` (schemaversion 5): `'program'` (utlagt från träningsprogrammet), `'eget'` (registrerat i appen) eller `'import'`.
`anstrangning` är upplevd intensitet 1–5. Saknad tid, distans eller ansträngning är `null`, aldrig 0.
Testtyper (schemaversion 5): `'armhavningar' | 'knaboj30s' | 'planka' | 'promenad2km' | 'sim100m' | 'annat'`. Samma typ kan följas över tid; `annat` grupperas på namnet. Om ett högre eller lägre värde är bättre följer av typen och sparas inte.

Planerade pass läggs ut från träningsprogrammet en gång per vecka (innevarande och nästa), så att ett flyttat eller borttaget pass inte kommer tillbaka. Ett eget pass på en kommande dag sparas också som `planerad` (med `kalla: 'eget'` och `passmallId: null`). Ett pass med status `genomford` får aldrig ha ett datum efter i dag (enhetens lokala dag); skrivvägen (`sparaPass`) stoppar det. Äldre sådana poster ändras inte utan flaggas för granskning (0.14.0).
Progressionsförslag och stegförslag räknas fram och sparas först när användaren godkänt dem (som en ändrad passmall respektive ett nytt stegmål med `fran`). Båda loggas som *Händelse*.

### Vanor

| Tabell | Innehåll |
|---|---|
| `vana` | `{ id, namn, fraga, aktivFran, aktivTill, ordning, arkiverad, koppling }` – högst 5 aktiva samtidigt. `koppling: 'alkoholfri' \| null` (schemaversion 6): dagar med registrerad alkohol får Nej automatiskt, och Nej tas bort om all alkohol tas bort. Ett eget Nej rörs aldrig annars. |
| `vanregistrering` | Nyckel `[datum, vanaId]`, `uppfylld: boolean`. Ingen rad = okänt. |

### Händelse

`{ id, tidpunkt, datum, typ, text }` – logg över ändringar som rapporten ska nämna: nytt program, ändrat mål, ny vana, import, återställning. Ett recept som ersätts vid import ger en händelse med `typ: 'recept'` (schemaversion 8 / fas 7d): ”Ersatt vid import: X (ändrat: …). 2 planerade tillagningar fick nya värden.”

### Meta (nyckel–värde)

`schemaversion`, `senasteSakerhetskopia`, `senasteOgonblicksbild`, `exempeldataBorttagen`, `exempelreceptSkapade` (exempelrecepten har lagts in en gång), `morgonfalt` (vilka frivilliga fält som visas direkt i morgonregistreringen, standard `["energi", "hunger", "taggar"]`. Listor sparade före fas 7b visar `taggar` tills fältet döljs; då sparas markören `ej:taggar`), `receptsortering` (senast vald sortering i receptlistan), `sondagsflode` (`{ vecka, steg, startad, klar }` – söndagsgenomgångens läge), `rapporttext:<måndag>` (`{ reflektion, fragor }` för veckans rapport), `veckomall` (`{ frukostId, matsalDagar, matsalStorlek, resterDagar }` – standardfrukost och matsalsluncher för *Fyll i standardmåltider*; `resterDagar` är veckodagar 1–7 då rester hemifrån föreslås till lunch, aldrig samma dag som matsal), `inkopsstartdataSkapad` (butikens kategorier och basvaror har lagts in en gång), `bassangM` (senast använda bassänglängd i meter), `stegforslagAvbojt` (dagen då ett stegförslag senast fick *Inte nu*), `progression:<passmallId>` (dagen då ett progressionsförslag för passmallen senast godkändes eller avböjdes – bara pass efter den dagen räknas för nästa förslag), `passUtlagda:<måndag>` (id för de träningsprogram vars pass redan lagts ut den veckan), `portionsminne` (senaste portionsstorlek per `recept:<id>` och `egen:<id>`), `extravarden` (`{ storlek: { liten, mellan, stor }, alkohol: { ol33, ol50, vin, drink, sprit } }` i kcal), `taggregler` (per markering: räknas bort från analysen, förvalt sjuk och resa), `midjaHoppad` (dagen då midjemåttet senast hoppades över i söndagsgenomgången), `betygStangda` (tillagningar vars rad ”Hur smakade … i går?” stängts, de senaste 20), `insikter` (`{ golvKcal, milstolpar }` – golvet för energimålet i förslag, förval 1 500, och om milstolpar visas).

Utanför databasen: `localStorage['stadig-uppdatering']` (`{ fran, tid }`) sätts när Uppdatera trycks och tas bort efter omstarten. Ingen persondata.

## 4. Relationer

```
Recept ──< Tillagning ──< Portion ──o Måltid
                                      │
Standardmåltid ──────────────────o────┘
Program ──< Mål          Vana ──< Vanregistrering
Traningsprogram ──< Passmall ──o< Pass
Dagslogg (en per datum)
```

`──<` = en till många, `──o` = valfri koppling.

## 5. Beräknade värden (sparas inte)

Alla är rena funktioner med tester.

- **Trendvikt:** tidsviktat exponentiellt medelvärde. `trend = föregående + (1 − 0,9^d) × (vikt − föregående)`, där `d` är antal dagar sedan förra mätningen. Luckor gör att nästa mätning väger tyngre, men skapar inga påhittade värden. Första mätningen startar trenden.
- **7-dagarsmedel och veckomedel:** medel av uppmätta vikter, alltid med antal mätningar (”80,1 kg, 5 mätningar”).
- **Näring per dag och vecka** – varje genomförd måltid hamnar i en grupp:
  - *Känt:* portion eller standardmåltid med näringsvärden. Vi vet vad som åts; värdena är receptets uppskattning.
  - *Uppskattat:* matsal (värden från inställningarna) eller äts ute med kcal angivet.
  - *Saknas:* okänt innehåll, eller näring saknas.
  - Planerade måltider som inte bekräftats visas separat som *planerat*.
- **Inköpslista:**
  1. Ta alla tillagningar med status *planerad* inom inköpsperioden.
  2. Skala varje ingrediens: `mangd × tillagning.portioner / recept.portioner`.
  3. Normalisera: g, kg → g. ml, dl, l, msk (15 ml), tsk (5 ml), krm (1 ml) → ml. st för sig.
  4. Summera per normaliserat namn (gemener, utan extra mellanslag) och enhetsgrupp. Olika grupper slås aldrig ihop: `2 st + 150 g`.
  5. Okänd mängd (`mangd: null`) visas som ”efter behov”, aldrig som 0.
  6. Lägg till återkommande och egna varor. Basvaror hamnar under ”Kolla hemma”.
  7. Kategori: användarens val i `varukategori` först, annars ingrediensens `kategori`, annars *Övrigt*. Sektionerna visas i butikens ordning.
  8. Visa i lämplig enhet. Mängden avrundas först och enheten väljs sedan, så att 999,6 g blir ”1 kg” och 999,6 ml ”1 l”, aldrig ”1000 g”. 1 000 g eller mer som kg. Volymer räknas i ml men visas i köksmått: 1 000 ml eller mer som l, 50 ml eller mer som dl, 15 ml eller mer som msk, 5 ml eller mer som tsk, annars krm. kg och l med upp till två decimaler (”1,25 l”). Skedmått avrundas till halva. Styck avrundas uppåt till närmaste halva (⅓ st → ½ st), så att listan aldrig visar mindre än det som behövs.
  9. Ingen omräkning mellan styck och vikt eller mellan volym och vikt – appen har inga omräkningsvärden. Ingrediens utan enhet räknas som en egen grupp. Se `IMPORTFORMAT.md`, avsnitt 10.
  10. Avbockad och finns hemma (V2, V3): behovet räknas också per källa. En vara är bekräftad bara när varje källa den har i perioden är bekräftad med minst samma mängd i varje enhetsgrupp. Är någon källa bekräftad men behovet större (fler portioner, ny tillagning i samma lista, ny enhet) kommer raden tillbaka med ”Behovet har ökat med 300 g”. Nytt ”efter behov” och poster utan sparad mängd frågas på nytt. Är ingen källa bekräftad (t.ex. förra veckans bock och nästa veckas tillagning) är raden en vanlig obockad rad. Att bekräfta en rad lägger till radens källor, att ta bort bocken tar bort bara dem. Källor för raderade tillagningar och återkommande varor från veckor som gått städas bort vid nästa ändring, men inte källor för lagade tillagningar.
- **Kopiera vecka (V1):** måltiderna som kan fyllas tas först, upptagna platser hoppas över. En tillagning kopieras bara om minst en av dess måltider får plats eller den hade lediga frysportioner, och inte om samma recept redan finns samma dag. Matlådor från en tillagning före källveckan, och platser vars tillagning hoppades över, lämnas tomma och nämns i kvittot som ”Saknar mat”. En tillagning utan måltider och utan frysportioner kopieras inte men nämns. Allt sker i en transaktion och kan ångras.
- **Insikter** (takt, förbränning, band, platå, prognos, observationer, stabilisering, milstolpar, förslag): se `docs/INSIKTER-ALGORITMER.md`.
- **Påminnelser:** portion i frysen kopplad till en måltid i dag eller i morgon → ”ta fram”. Planerad tillagning i dag, eller försenad högst 7 dagar → ”laga”. Tillgänglig kylportion som legat `kylHallbarhetDagar` dagar eller mer (räknat från tining eller tillagning) → ”ät eller frys”.

## 6. Historik

- Program, mål och vanor har datum. Ett nytt program påverkar inte gamla dagsloggar.
- Tillagningar kopierar receptets namn och näring, så gamla veckor ser likadana ut även om receptet ändras, ersätts vid import eller arkiveras. Planerade tillagningar följer receptet; lagade är låsta. En måltid som bekräftas markerar alltid sin tillagning som lagad, så en ätet portion får aldrig nya värden.
- Matsalsmåltider kopierar sina värden på samma sätt, så att ändrade matsalsvärden i inställningarna inte skriver om gamla veckor.
- Ändringar som påverkar tolkningen av historiken loggas som *Händelse*.

## 7. Versioner och migreringar

- Databasen har ett versionsnummer (Dexie `db.version(n)`). Version 1 skapas i fas 2. Version 2 (fas 4) lägger till `receptbild` och `receptminiatyr`; migreringen rör inga befintliga poster. Version 3 (fas 5) lägger till `Portion.tinadDatum`, `Maltid.planerat` och index på `maltid.innehall.portionId`; migreringen sätter de nya fälten till `null`. Version 4 (fas 6) lägger till `min`, `max` och `fran` på programmens mål; migreringen sätter dem till `null` och rör inga tabeller. Version 5 (fas 7) lägger till `Pass.simning`, `Pass.kalla` och `FysisktTest.typ` samt index på `pass.typ`, `pass.passmallId` och `fysisktTest.typ`; migreringen sätter `simning: null`, `kalla` till `'program'` om passet har en passmall och annars `'eget'`, och `typ: 'annat'` på tester. Befintliga värden skrivs inte över. Version 6 (fas 7b) lägger till tabellerna `extra` (`'id, datum'`) och `dagstagg` (`'id, fran, till'`), `Maltid.portionsstorlek`, låsta värden `naring` på egna måltider (även i `planerat`), `Tillagning.betyg` och `betygAnteckning` samt `Vana.koppling`; migreringen sätter `portionsstorlek: 1` och övriga nya fält till `null`. Version 7 (fas 7c) lägger till tabellen `forslag` (`'id, datum, status'`), `Profil.kon`, `Program.typ` och `Program.stabiliseringsbandKg`; migreringen sätter `kon: null`, `typ: 'viktnedgang'` på huvudprogram och `null` på utmaningar, och `stabiliseringsbandKg: null`. Version 8 (fas 7d) lägger till `upphovsperson`, `receptUrl`, `naringskalla`, `anpassning`, `kategori`, `bildfil`, `bildkalla` och `naringsstatus` på recept; tabellerna och indexen är oförändrade. Migreringen delar den gamla källtexten (`delaKalla` i `src/recept/kalla.ts`): ”X, näring från Y” (även ”X – näringsvärden från Y” och ”X (näring: Y)”) blir `kalla` X och `naringskalla` Y; ”Näring från Y” eller bara en näringsdatabas (Livsmedelsverket, Matvaretabellen, Fineli, USDA, Frida) blir bara `naringskalla`; allt annat – även bara ”AI-coach” – stannar i `kalla`. Övriga nya fält blir `null` och `naringsstatus` `'uppskattat'`.
- **Varje schemaändring:** ny version + migrering + test som migrerar data från föregående version.
- **Migreringar är rena funktioner** på vanliga objekt (`migrera1till2(data) → data`). Samma funktioner används när databasen uppgraderas och när en äldre säkerhetskopia återställs.
- **Ögonblicksbild före migrering:** hela databasen sparas i en separat databas (`halsoapp-ogonblicksbilder`) innan uppgraderingen och innan en återställning. Högst tre sparas. Misslyckas migreringen kan den återställas, och felskärmen kan spara den som säkerhetskopia.
  - Fält per bild: `tidpunkt`, `orsak` (`fore-migrering` | `fore-aterstallning`), `schemaversion`, `data`, och från 0.12.0 `klar` (tidpunkt då uppgraderingen eller återställningen lyckades) och `bytes` (ungefärlig storlek). Fälten saknar index, så ögonblicksbildernas databas har kvar sin version 1.
  - När appen startar tas bilder bort som blev klara för mer än 30 dagar sedan. Den senaste sparas alltid. En bild från en uppgradering som inte blev klar tas aldrig bort automatiskt. Äldre bilder utan `klar` räknas från sin tidpunkt om databasen redan är nyare (före återställning: alltid från tidpunkten). Reglerna finns i `src/db/ogonblicksbildRegler.ts`.
  - Under *Inställningar → Lagring* visas varje bild med datum, orsak, version, storlek och när den tas bort.
- **Migreringsregel:** varje migreringssteg läser och skriver bara tabellerna i sin egen versions schema. `src/db/uppgradering.test.ts` öppnar en databas från varje äldre version direkt med det senaste schemat.

**Säkerhetskopia**

```json
{
  "format": "halsoapp-sakerhetskopia",
  "version": 1,
  "schemaversion": 1,
  "exporterad": "2027-01-10T19:30:00+01:00",
  "data": { "dagslogg": [], "recept": [] }
}
```

- `version` är filformatets version, `schemaversion` databasens.
- Återställning: läs filen → kontrollera mot filens schemaversion → migrera till aktuell schemaversion → kontrollera igen → förhandsgranska (antal poster nu → i kopian, vad som försvinner, datumintervall) → bekräfta → kontrollera i skrivfunktionen → ögonblicksbild av nuvarande data → ersätt i en transaktion.
- **Kontrollen** (från 0.13.0, `src/sakerhetskopia/kontroll.ts`) stoppar återställningen och namnger tabellen när:
  - en tabell i schemat saknas (en tom lista är giltig; en kopia med `"bilder": false` får sakna bildtabellerna),
  - en post saknar sin nyckel eller två poster har samma nyckel (också sammansatta nycklar),
  - en portion pekar på en tillagning, en måltid (innehåll eller planerat) på en portion eller en tillagning på ett recept som saknas i kopian.
  Övriga referenser (en bild utan recept, en vanregistrering utan vana) ger bara en varning. Appens egna exporter har alltid haft med alla tabeller (`lasAllaTabeller`).
- **Ögonblicksbilder** kan sparas som säkerhetskopia under *Inställningar → Lagring*. Texten går igenom samma kontroll innan den delas eller laddas ner.
- Säkerhetskopior från en *nyare* version av appen avvisas med uppmaningen att uppdatera appen.
- **Utan bilder** (från 0.12.0): användaren väljer *Med bilder* (förvalt) eller *Utan bilder* och ser storleken på båda innan kopian delas. En kopia utan bilder saknar tabellerna `receptbild` och `receptminiatyr` och har fältet `"bilder": false`. Filformatet är fortfarande version 1; kopior utan fältet har bilder. Återställs en kopia utan bilder behålls appens bilder för de recept som finns i kopian; bilder till andra recept tas bort. Förhandsgranskningen säger det.
