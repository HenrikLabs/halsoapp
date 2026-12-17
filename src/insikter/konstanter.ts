/**
 * Konstanter och trösklar för insikterna (fas 7c). Samlade här så att de kan justeras efter
 * erfarenhet. Formlerna och varför värdena valts står i docs/INSIKTER-ALGORITMER.md.
 */

/* ---------- Takt (INSIKTER 4.2) ---------- */

/** Takten räknas på trendvikten de senaste så här många dagarna. */
export const TAKT_FONSTER_DAGAR = 21
/** Vägningarna i fönstret måste spänna över minst så här många dagar (första till sista, inklusive). */
export const TAKT_MIN_SPANN_DAGAR = 14
/** Minsta antal vägningar i fönstret. */
export const TAKT_MIN_VAGNINGAR = 10
/**
 * Golv för vägningarnas spridning kring linjen, kg (en standardavvikelse), när intervallet räknas (D2).
 * Kroppsvikten varierar med vätska från dag till dag och vägs med en decimal, så likadana vägningar
 * bevisar inte att takten är exakt känd. Vanlig data (0,3–0,5 kg) ligger över golvet och påverkas inte.
 */
export const TAKT_MIN_SD_KG = 0.2

/** z-värdet för ett tvåsidigt 80-procentigt intervall (normalfördelning). */
export const Z80 = 1.2816

/* ---------- Förbränning (4.3) ---------- */

/** Energitäthet för viktförändring, kcal per kg. */
export const ENERGITATHET_KCAL_PER_KG = 7700
/** Fönster för förbränningen från data. */
export const FORBRANNING_FONSTER_DAGAR = 28
/** Minsta antal dagar med komplett intag i fönstret. */
export const FORBRANNING_MIN_DAGAR = 14
/** Dagar efter programstart eller stor ändring av intaget som räknas bort (vatten och glykogen). */
export const UPPSTART_DAGAR = 14
/** En ändring av energimålets mitt med minst så här mycket räknas som stor. */
export const STOR_ANDRING_KCAL = 300
/** Förbränningen får ändras högst så här mycket per vecka. */
export const FORBRANNING_MAX_ANDRING_VECKA = 150
/** Osäkerheten (en standardavvikelse) i formelns startvärde. */
export const FORBRANNING_STARTOSAKERHET = 250
/**
 * Golv för osäkerheten i förbränningen från data, kcal (en standardavvikelse) (D2). Förbränningen visas
 * avrundad till 50 kcal, så datan får inte påstå större precision än så. Utan golv gav helt jämna data
 * spridningen 0 och sammanvägningen NaN.
 */
export const FORBRANNING_DATA_MIN_SD = 50
/** Serien vecka för vecka börjar som tidigast så här många veckor bakåt. */
export const FORBRANNING_HISTORIK_VECKOR = 16

/** Aktivitetsfaktor från stegsnittet (de 14 dagarna före). Utan steg används den lägsta. */
export const AKTIVITETSFAKTORER: readonly { minSteg: number; faktor: number }[] = [
  { minSteg: 0, faktor: 1.2 },
  { minSteg: 5000, faktor: 1.3 },
  { minSteg: 7500, faktor: 1.4 },
  { minSteg: 10000, faktor: 1.5 },
]

/* ---------- Förväntat band (4.4) ---------- */

/** Bandets grundbredd (±) i kg, för att trenden aldrig är exakt. */
export const BAND_BAS_KG = 0.3
/** Bandet förlängs så här många dagar framåt (märkt som prognos). */
export const BAND_FRAMAT_DAGAR = 14
/** Takt som räknas som ”i stort sett oförändrad”, kg/vecka. */
export const OFORANDRAD_KG_VECKA = 0.05

/* ---------- Platå (4.5) ---------- */

/** Taktintervallet ska ha innehållit 0 varje dag i så här många dagar. */
export const PLATA_DAGAR = 7
export const PLATA_MIN_VAGNINGAR_VECKA = 5
export const PLATA_MIN_KOMPLETTA = 0.7
export const PLATA_MIN_FOLJSAMHET = 0.8
/** Midjan räknas som minskad från så här många cm. */
export const MIDJA_MINSKNING_CM = 1

/* ---------- Prognos (4.6) ---------- */

export const PROGNOS_MIN_DAGAR = 28
/** Längre än så visas bara ”tidigast”. */
export const PROGNOS_MAX_VECKOR = 104
/** Delmålen ligger på hela 5 kg. */
export const DELMAL_STEG_KG = 5

/* ---------- Observationer (4.7) och följsamhet ---------- */

export const OBS_FONSTER_DAGAR = 14
/** Följsamheten räknas från egna svar när det finns minst så här många på 14 dagar. */
export const FOLJSAMHET_MIN_SVAR = 7
/** Annars från dagar med komplett intag mot energimålet, minst så här många. */
export const FOLJSAMHET_MIN_INTAGSDAGAR = 7

/* ---------- Stabilisering (4.8) ---------- */

export const STABILISERING_BAND_KG = 1.5
/** Dagar efter starten som inte räknas i bandkontrollen (vätska när kolhydraterna ökar). */
export const STABILISERING_UPPSTART_DAGAR = 14
/** Upptrappningen mot förbränningen. */
export const UPPTRAPPNING_STEG_KCAL = 150
export const UPPTRAPPNING_MAX_STEG = 4
/** Bredden (±) på energimålet när det bara finns ett värde. */
export const ENERGIMAL_HALVBREDD_KCAL = 100

/* ---------- Förslag (5) ---------- */

export const STANDARD_GOLV_KCAL = 1500
export const FORSLAG_MELLANRUM_DAGAR = 14
export const FORSLAG_MIN_DATA_DAGAR = 21
export const FORSLAG_SANKNING_KCAL = 150
export const FORSLAG_OKNING_KCAL = 150
export const FORSLAG_OKNING_LITEN_KCAL = 100
/** Ökningar går aldrig över förbränningen plus så här mycket. */
export const FORSLAG_OKNING_MAX_OVER_FORBRANNING = 200
/** Minsta ändring som är värd att föreslå. */
export const FORSLAG_MIN_ANDRING_KCAL = 50
/** Ingen sänkning när takten redan är så här snabb, % av kroppsvikten per vecka. */
export const MAXTAKT_PROCENT = 1
/** Långsammare än så räknas som för långsamt (beslut fas 7c). */
export const LANGSAM_TAKT_PROCENT = 0.25
/** Datakvalitet: förslag när vägningarna är färre än så här per vecka (21 dagar). */
export const FORSLAG_MIN_VAGNINGAR_VECKA = 4
/** Datakvalitet: förslag när så här många av de senaste 7 dagarna saknar komplett intag. */
export const FORSLAG_DAGAR_UTAN_NARING = 4
export const FORSLAG_FOLJSAMHET_UNDER = 0.8
export const FORSLAG_FOLJSAMHET_FALL = 0.15
export const FORSLAG_STEG_MINSKNING = 0.2
export const FORSLAG_STEG_MINSKNING_ABS = 1000
/** Ungefärlig energi per steg och kg kroppsvikt. */
export const KCAL_PER_STEG_OCH_KG = 0.0005
/** Nära golvet: energimålet högst så här mycket över golvet … */
export const NARA_GOLV_KCAL = 100
/** … i så här många dagar. */
export const NARA_GOLV_DAGAR = 28
export const UTVARDERING_DAGAR = 21
export const PAMINN_DAGAR = 7

/* ---------- Milstolpar (4.9) ---------- */

export const KONTINUITET_MILSTOLPAR: readonly number[] = [30, 100, 365, 500, 1000]
export const MILSTOLPE_VIKT_STEG_KG = 5
/** Minsta antal dagar med steg för att en vecka ska jämföras. */
export const STEGVECKA_MIN_DAGAR = 4
/** Minsta antal tidigare veckor, pass eller resultat innan ett ”nytt bästa” räknas. */
export const MILSTOLPE_MIN_TIDIGARE = 3
/** Milstolpar under Insikter visas så här många dagar bakåt. */
export const MILSTOLPAR_VISAS_DAGAR = 60
