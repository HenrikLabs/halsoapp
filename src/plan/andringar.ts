/**
 * Ändringar som kan ångras. En ändring är en lista av { tabell, nyckel, fore, efter }.
 * Rena funktioner räknar fram ändringarna på en arbetskopia; tillampa() skriver dem och
 * angra() skriver tillbaka det som fanns före – allt i en transaktion.
 */
import type { StadigDatabas } from '../db/databas'
import type { Extra, Maltid, Portion, Standardmaltid, Tidpunkt, Tillagning } from '../db/typer'

export interface Andring {
  tabell: string
  /** Postens nyckel. Sammansatt nyckel (t.ex. vanregistrering [datum, vanaId]) som lista. */
  nyckel: string | [string, string]
  /** Posten före. undefined = fanns inte. */
  fore: unknown
  /** Posten efter. undefined = tas bort. */
  efter: unknown
}

/** Det planen bygger på: tillagningar, portioner, måltider, standardmåltider (mina måltider) och extra. */
export interface Planlage {
  tillagningar: readonly Tillagning[]
  portioner: readonly Portion[]
  maltider: readonly Maltid[]
  standardmaltider: readonly Standardmaltid[]
  /** Snacks, efterrätt, dryck, annat och alkohol. (Schemaversion 6.) */
  extra: readonly Extra[]
}

export const TOMT_PLANLAGE: Planlage = { tillagningar: [], portioner: [], maltider: [], standardmaltider: [], extra: [] }

type Planposter = { tillagning: Tillagning; portion: Portion; maltid: Maltid; standardmaltid: Standardmaltid; extra: Extra }
export type Plantabell = keyof Planposter

/**
 * En arbetskopia av planen. Ändringar görs i minnet och samlas till en ändringslista.
 * Läsningar ser de ändringar som redan gjorts.
 */
export class Arbetskopia {
  private readonly poster: { [T in Plantabell]: Map<string, Planposter[T]> }
  private readonly ursprung = new Map<string, unknown>()
  private readonly ordning: string[] = []

  constructor(
    lage: Planlage,
    readonly nu: Tidpunkt,
  ) {
    this.poster = {
      tillagning: new Map(lage.tillagningar.map((p) => [p.id, p])),
      portion: new Map(lage.portioner.map((p) => [p.id, p])),
      maltid: new Map(lage.maltider.map((p) => [p.id, p])),
      standardmaltid: new Map(lage.standardmaltider.map((p) => [p.id, p])),
      extra: new Map(lage.extra.map((p) => [p.id, p])),
    }
  }

  hamta<T extends Plantabell>(tabell: T, id: string): Planposter[T] | undefined {
    return this.poster[tabell].get(id) as Planposter[T] | undefined
  }

  alla<T extends Plantabell>(tabell: T): Planposter[T][] {
    return [...this.poster[tabell].values()] as Planposter[T][]
  }

  /** Läget som det ser ut nu, med alla ändringar. */
  lage(): Planlage {
    return {
      tillagningar: this.alla('tillagning'),
      portioner: this.alla('portion'),
      maltider: this.alla('maltid'),
      standardmaltider: this.alla('standardmaltid'),
      extra: this.alla('extra'),
    }
  }

  private minnsUrsprung(tabell: Plantabell, id: string) {
    const nyckel = `${tabell}\u0000${id}`
    if (!this.ursprung.has(nyckel)) {
      this.ursprung.set(nyckel, this.poster[tabell].get(id))
      this.ordning.push(nyckel)
    }
  }

  /** Sparar en post. `andrad` sätts till nu; en ny post får även `skapad`. */
  satt<T extends Plantabell>(tabell: T, post: Omit<Planposter[T], 'skapad' | 'andrad'> & { skapad?: Tidpunkt; andrad?: Tidpunkt }): Planposter[T] {
    const id = post.id
    this.minnsUrsprung(tabell, id)
    const fore = this.poster[tabell].get(id)
    const ny = { ...post, skapad: fore?.skapad ?? post.skapad ?? this.nu, andrad: this.nu } as Planposter[T]
    ;(this.poster[tabell] as Map<string, Planposter[T]>).set(id, ny)
    return ny
  }

  /** Ändrar fält i en befintlig post. */
  andra<T extends Plantabell>(tabell: T, id: string, falt: Partial<Planposter[T]>): Planposter[T] {
    const fore = this.hamta(tabell, id)
    if (!fore) throw new Error(`${tabell} ${id} finns inte`)
    return this.satt(tabell, { ...fore, ...falt })
  }

  taBort(tabell: Plantabell, id: string): void {
    if (!this.poster[tabell].has(id)) return
    this.minnsUrsprung(tabell, id)
    this.poster[tabell].delete(id)
  }

  /** Ändringarna sedan arbetskopian skapades. Poster som blev som förut tas inte med. */
  andringar(): Andring[] {
    const resultat: Andring[] = []
    for (const nyckel of this.ordning) {
      const [tabell, id] = nyckel.split('\u0000') as [Plantabell, string]
      const fore = this.ursprung.get(nyckel)
      const efter = this.poster[tabell].get(id)
      if (fore === efter) continue
      resultat.push({ tabell, nyckel: id, fore, efter })
    }
    return resultat
  }
}

/** Slår ihop ändringar som görs efter varandra: första `fore` och sista `efter` per post. */
export function slaIhop(...listor: readonly (readonly Andring[])[]): Andring[] {
  const per = new Map<string, Andring>()
  for (const a of listor.flat()) {
    const nyckel = `${a.tabell}\u0000${Array.isArray(a.nyckel) ? a.nyckel.join('\u0000') : a.nyckel}`
    const tidigare = per.get(nyckel)
    per.set(nyckel, tidigare ? { ...tidigare, efter: a.efter } : a)
  }
  return [...per.values()].filter((a) => a.fore !== a.efter)
}

/** Ändringarna baklänges: det som var efter blir före. */
export function omvand(andringar: readonly Andring[]): Andring[] {
  return [...andringar].reverse().map((a) => ({ ...a, fore: a.efter, efter: a.fore }))
}

async function skriv(db: StadigDatabas, andringar: readonly Andring[]): Promise<void> {
  if (andringar.length === 0) return
  const tabeller = [...new Set(andringar.map((a) => a.tabell))].map((t) => db.table(t))
  await db.transaction('rw', tabeller, async () => {
    for (const a of andringar) {
      const tabell = db.table(a.tabell)
      if (a.efter === undefined) await tabell.delete(a.nyckel)
      else await tabell.put(a.efter)
    }
  })
}

/** Skriver ändringarna i en transaktion. */
export function tillampa(db: StadigDatabas, andringar: readonly Andring[]): Promise<void> {
  return skriv(db, andringar)
}

/** Ångrar ändringarna: allt återgår till hur det var före. */
export function angra(db: StadigDatabas, andringar: readonly Andring[]): Promise<void> {
  return skriv(db, omvand(andringar))
}

/** Läser planens tabeller. */
export async function lasPlanlage(db: StadigDatabas): Promise<Planlage> {
  const [tillagningar, portioner, maltider, standardmaltider, extra] = await Promise.all([
    db.tillagning.toArray(),
    db.portion.toArray(),
    db.maltid.toArray(),
    db.standardmaltid.toArray(),
    db.extra.toArray(),
  ])
  return { tillagningar, portioner, maltider, standardmaltider, extra }
}

/**
 * Kör en ren planändring mot databasen och returnerar ändringarna (för Ångra).
 * Läsning, beräkning och skrivning sker i en och samma transaktion över planens tabeller. Två
 * ändringar samtidigt (t.ex. ett dubbeltryck på Kopiera vecka) körs då efter varandra, och den andra
 * bygger på det den första skrev (V1). Ändringen är synkron och väntar aldrig på något utanför
 * databasen, så transaktionen kan inte avslutas i förtid.
 */
export async function korPlanandring(
  db: StadigDatabas,
  nu: Tidpunkt,
  andring: (kopia: Arbetskopia) => void,
): Promise<Andring[]> {
  return db.transaction('rw', [db.tillagning, db.portion, db.maltid, db.standardmaltid, db.extra], async () => {
    const kopia = new Arbetskopia(await lasPlanlage(db), nu)
    const svar: unknown = andring(kopia)
    // Att vänta på något utanför databasen skulle avsluta transaktionen i förtid.
    if (typeof (svar as { then?: unknown } | null)?.then === 'function') throw new Error('En planändring får inte vara asynkron.')
    const andringar = kopia.andringar()
    await tillampa(db, andringar)
    return andringar
  })
}
