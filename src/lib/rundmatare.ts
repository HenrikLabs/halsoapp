/**
 * Rundmätarens geometri (designrunda 4): samma regler som den vågräta mätaren (src/lib/matare.ts), men
 * längs en båge på 270 grader som börjar nere till vänster. Fylld båge = känt, randig = planerat,
 * två streck = målintervallet (ett streck för ett enda mål). Ren funktion så att den kan testas.
 */
import { matarlage, type Matarvarden } from './matare'

export const RUND_START = 135
export const RUND_SVEP = 270

export type Rundmatarlage = {
  /** Hela spåret. */
  spar: string
  /** Planerat (ritas bara där det går längre än det kända). Tom sträng = inget. */
  plan: string
  /** Det kända. Tom sträng = okänt eller 0. */
  fyll: string
  /** Streck för målet: ett eller två, som linjer från (x1, y1) till (x2, y2). */
  streck: { x1: number; y1: number; x2: number; y2: number }[]
}

const runda = (v: number) => Math.round(v * 10) / 10

/** Punkt på cirkeln för en andel (0–100 %) av bågen. */
export function rundpunkt(procent: number, mitt: number, radie: number): [number, number] {
  const vinkel = ((RUND_START + (RUND_SVEP * Math.max(0, Math.min(100, procent))) / 100) * Math.PI) / 180
  return [runda(mitt + radie * Math.cos(vinkel)), runda(mitt + radie * Math.sin(vinkel))]
}

/** SVG-väg för bågen från 0 till `procent`. Tom sträng om inget ska ritas. */
export function bage(procent: number, mitt: number, radie: number): string {
  if (procent <= 0) return ''
  const [x1, y1] = rundpunkt(0, mitt, radie)
  const [x2, y2] = rundpunkt(procent, mitt, radie)
  const stor = (procent / 100) * RUND_SVEP > 180 ? 1 : 0
  return `M${x1} ${y1} A ${radie} ${radie} 0 ${stor} 1 ${x2} ${y2}`
}

export function rundmatarlage(varden: Matarvarden, storlek: number, tjocklek = 14): Rundmatarlage {
  const l = matarlage(varden)
  // D3: utan mål finns ingen skala – då ritas ingen ring alls.
  if (!l) return { spar: '', plan: '', fyll: '', streck: [] }
  const mitt = storlek / 2
  const radie = mitt - tjocklek / 2 - 5
  const streckVid = (p: number) => {
    const [x1, y1] = rundpunkt(p, mitt, radie - tjocklek / 2 - 1)
    const [x2, y2] = rundpunkt(p, mitt, radie + tjocklek / 2 + 3)
    return { x1, y1, x2, y2 }
  }
  const streck = l.mal === null ? [] : l.mal.sort === 'intervall' ? [streckVid(l.mal.fran), streckVid(l.mal.till)] : [streckVid(l.mal.vid)]
  return { spar: bage(100, mitt, radie), plan: bage(l.plan, mitt, radie), fyll: bage(l.fyll, mitt, radie), streck }
}
