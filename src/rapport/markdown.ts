/**
 * Veckorapporten som Markdown – texten som kopieras eller delas till AI-coachen.
 * ”–” betyder saknas. Inget saknat räknas som 0.
 */
import { MALAGE_TEXT, maltext, type Malage } from '../db/program'
import type { Dagslogg, Mal } from '../db/typer'
import { formateraDatum, type Datum } from '../lib/datum'
import { SAKNAS, formateraDecimal, formateraHeltal, formateraKcal, formateraProtein, formateraVikt } from '../lib/tal'
import { forandringstext } from '../lib/vikt'
import { ANSTRANGNING_TEXT, PASSTYPER, PASSTYP_TEXT, formateraDistans, passdetaljer } from '../traning/pass'
import { TESTTYPER } from '../traning/statistik'
import { vantext } from '../traning/vanor'
import type { Pass } from '../db/typer'
import { alkoholtext, extraNamn, extratext } from '../plan/extra'
import { atetSumma, portionsstorlekText } from '../plan/naring'
import { TAGG_NAMN, taggperiodtext } from '../plan/taggar'
import type { Extra } from '../db/typer'
import { kortDag, type Rapportdag, type Rapportmaltid, type Veckorapport } from './veckodata'

const FOLJSAMHET: Record<NonNullable<Dagslogg['foljsamhet']>, string> = { ja: 'ja', delvis: 'delvis', nej: 'nej' }
const TYPNAMN = { frukost: 'Frukost', lunch: 'Lunch', middag: 'Middag', mellanmal: 'Mellanmål' } as const
const GRUPP = { kant: 'känt', uppskattat: 'uppskattat', saknas: 'näring saknas' } as const

/** Vanliga mellanslag i stället för hårda – texten klistras in i chattar och ska vara lätt att läsa och tolka. */
const enkel = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')
const antal = (n: number, en: string, flera: string) => `${n} ${n === 1 ? en : flera}`
const kcal = (v: number) => `${formateraKcal(v)} kcal`
const gram = (v: number) => `${formateraProtein(v)} g`
/** All näring från måltider är en uppskattning och skrivs med ≈ (S3). Mål skrivs utan. */
const ukcal = (v: number) => `≈ ${kcal(v)}`
const ugram = (v: number) => `≈ ${gram(v)}`
/** Tecken som skulle bryta en tabell eller rubrik. */
const ren = (text: string) => text.replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ').trim()

function datumintervall(mandag: Datum, sondag: Datum): string {
  return `${formateraDatum(mandag, 'kortMedAr').replace(/ \d{4}$/, '')} – ${formateraDatum(sondag, 'kortMedAr')}`
}

function lageText(lage: Malage | null): string {
  return lage ? ` (${MALAGE_TEXT[lage]} målet)` : ''
}

function ovrigtMal(m: Mal): string {
  const varde =
    m.min !== null && m.max !== null
      ? `${formateraDecimal(m.min, 0)}–${formateraDecimal(m.max, 0)}`
      : m.min !== null
        ? `minst ${formateraDecimal(m.min, 0)}`
        : m.max !== null
          ? `högst ${formateraDecimal(m.max, 0)}`
          : m.varde !== null
            ? formateraDecimal(m.varde, m.typ === 'vikt' ? 1 : 0)
            : null
  const delar = [m.text || m.typ, varde !== null ? `${varde}${m.enhet ? ` ${m.enhet}` : ''}` : null].filter(Boolean)
  return delar.join(': ')
}

function cell(varde: string | null, vantar: boolean): string {
  if (varde !== null) return varde
  return vantar ? 'väntar' : SAKNAS
}

function skala(v: number | null): string | null {
  return v === null ? null : `${v}/5`
}

function sovn(l: Dagslogg | null): string | null {
  if (!l || (l.sovnTimmar === null && l.sovnKvalitet === null)) return null
  const delar = [l.sovnTimmar !== null ? `${formateraDecimal(l.sovnTimmar, 1)} h` : null, skala(l.sovnKvalitet)].filter(Boolean)
  return delar.join(', ')
}

function dagensNaring(dag: Rapportdag): string {
  if (dag.kcal !== null) {
    const lage = (l: Malage | null) => (l ? ` (${MALAGE_TEXT[l]})` : '')
    const p = dag.protein !== null ? `, ${ugram(dag.protein)} protein${lage(dag.proteinLage)}` : ', protein delvis okänt'
    return `${ukcal(dag.kcal)}${lage(dag.kcalLage)}${p}`
  }
  if (dag.maltider.length === 0 && dag.extra.length === 0) return SAKNAS
  const atet = atetSumma(dag.naring).kcal
  return `ofullständig${atet > 0 ? `: minst ${ukcal(atet)}` : ''} (${orsak(dag)})`
}

/** Varför en dag inte har komplett näring. */
function orsak(dag: Rapportdag): string {
  if (dag.maltider.length === 0) return 'inga måltider registrerade'
  const delar: string[] = []
  if (dag.saknade.length > 0) delar.push(`${dag.saknade.map((t) => TYPNAMN[t].toLowerCase()).join(' och ')} saknas`)
  if (dag.naring.saknas > 0) delar.push(`${dag.naring.saknas} ${dag.naring.saknas === 1 ? 'måltid' : 'måltider'} utan näring`)
  const obekraftade = dag.naring.planerat.antal + dag.naring.planerat.saknas
  if (obekraftade > 0) delar.push(`${obekraftade} ${obekraftade === 1 ? 'måltid' : 'måltider'} inte bekräftad${obekraftade === 1 ? '' : 'e'}`)
  return delar.length > 0 ? delar.join(', ') : 'inga ätna måltider'
}

function maltidsrad(m: Rapportmaltid): string {
  const varden =
    m.kcal !== null ? ` – ${ukcal(m.kcal)}${m.protein !== null ? `, ${ugram(m.protein)} protein` : ''}` : ''
  const status =
    m.status === 'ej_aten' ? 'åts inte' : m.status === 'planerad' ? 'planerad, inte bekräftad' : GRUPP[m.grupp]
  const avsteg = m.planeratNamn ? ` (i stället för planerat: ${ren(m.planeratNamn)})` : ''
  const storlek = m.portionsstorlek !== 1 && m.status !== 'ej_aten' ? ` (${portionsstorlekText(m.portionsstorlek)} portion)` : ''
  return `- ${TYPNAMN[m.typ]}: ${ren(m.namn)}${storlek}${avsteg}${m.status === 'ej_aten' ? '' : varden} · ${status}`
}

function extrarad(e: Extra): string {
  return `- ${e.sort === 'alkohol' ? 'Alkohol' : 'Extra'}: ${ren(extraNamn(e))} – ${ukcal(e.kcal)} · uppskattat`
}

function passstatus(p: Pass, idag: Datum): string {
  if (p.status === 'genomford') return 'genomfört'
  if (p.status === 'ej_genomford') return 'blev inte av'
  return p.datum < idag ? 'inte markerat' : 'planerat'
}

function passrad(p: Pass, idag: Datum): string {
  const delar = passdetaljer(p)
  if (p.anstrangning !== null) delar.push(`ansträngning ${p.anstrangning} av 5 (${ANSTRANGNING_TEXT[p.anstrangning].toLowerCase()})`)
  const namn = p.namn && p.namn !== PASSTYP_TEXT[p.typ] ? `${PASSTYP_TEXT[p.typ]} – ${ren(p.namn)}` : PASSTYP_TEXT[p.typ]
  return `- ${kortDag(p.datum)}: ${namn}${delar.length > 0 ? `: ${delar.join(' · ')}` : ''} · ${passstatus(p, idag)}`
}

function aktivitet(r: Veckorapport, rad: (...rader: string[]) => void): void {
  const t = r.traning
  const a = t.aktivitet
  if (t.stegmal !== null) {
    const nadd = a.stegmal ? ` – nått ${a.stegmal.nadda} av ${antal(a.stegmal.kanda, 'dag', 'dagar')} med kända steg` : ''
    rad(`- Stegmål: minst ${formateraHeltal(t.stegmal)} per dag${nadd}`)
  }
  const ejMarkerade = t.pass.filter((p) => p.status === 'planerad' && p.datum < r.idag).length
  const ejAv = t.pass.filter((p) => p.status === 'ej_genomford').length
  const tillagg = [ejAv > 0 ? `${ejAv} blev inte av` : '', ejMarkerade > 0 ? `${ejMarkerade} inte ${ejMarkerade === 1 ? 'markerat' : 'markerade'}` : ''].filter(Boolean)
  rad(`- Pass: ${a.genomforda} genomförda${a.minuter > 0 ? `, ${a.minuter} min totalt` : ''}${tillagg.length > 0 ? ` (${tillagg.join(', ')})` : ''}`)
  for (const typ of PASSTYPER) {
    const s = a.perTyp[typ]
    if (!s) continue
    const delar = [antal(s.antal, 'pass', 'pass')]
    if (s.minuter > 0) delar.push(`${s.minuter} min`)
    if (s.km > 0) delar.push(formateraDistans(s.km, typ === 'simning'))
    if (s.minuterOkant > 0) delar.push(`tid saknas för ${s.minuterOkant}`)
    rad(`  - ${PASSTYP_TEXT[typ]}: ${delar.join(', ')}`)
  }
  if (t.pass.length > 0) {
    rad('', '### Pass dag för dag', '')
    for (const p of t.pass) rad(passrad(p, r.idag))
  }
  if (t.tester.length > 0) {
    rad('', '### Fysiska tester', '')
    for (const x of t.tester) {
      const namn = x.typ === 'annat' ? ren(x.namn) : TESTTYPER[x.typ].namn
      const enhet = x.typ === 'annat' ? x.enhet : TESTTYPER[x.typ].enhet
      rad(`- ${kortDag(x.datum)}: ${namn} ${formateraDecimal(x.varde, Number.isInteger(x.varde) ? 0 : 1)}${enhet ? ` ${ren(enhet)}` : ''}`)
    }
  }
  if (t.vanor.length > 0) {
    rad('', '### Vanor', '')
    for (const v of t.vanor) rad(`- ${ren(v.namn)}: ${vantext(v)}`)
  }
}

export function veckorapportMarkdown(r: Veckorapport, reflektion: string, fragor: string): string {
  const ut: string[] = []
  const rad = (...t: string[]) => ut.push(...t)
  const k = r.kvalitet

  rad(`# Veckorapport vecka ${r.vecka.vecka}, ${r.vecka.ar}`, '')
  rad(`**Period:** ${datumintervall(r.mandag, r.sondag)}  `)
  if (r.program) rad(`**Program:** ${ren(r.program.namn)}${r.program.vecka !== null ? `, vecka ${r.program.vecka}` : ''}  `)
  else rad('**Program:** inget aktivt program  ')
  if (r.utmaningar.length > 0) rad(`**Utmaningar:** ${r.utmaningar.map(ren).join(', ')}  `)
  rad(`Skapad ${formateraDatum(r.idag, 'kortMedAr')} i appen Stadig. ”–” betyder saknas, ”≈” uppskattat (all näring är en uppskattning), ”väntar” att det registreras morgonen efter.`, '')

  // Mål överst, med veckan jämförd mot dem.
  rad('## Mål', '')
  rad(`- **Energi:** ${maltext('kcal', r.mal.kcal)}`)
  rad(`- **Protein:** ${maltext('protein', r.mal.protein)}`)
  for (const m of r.program?.ovrigaMal ?? []) rad(`- ${ren(ovrigtMal(m))}`)
  rad('')
  const j = r.jamforelse
  if (j.kompletta === 0) {
    rad('**Veckan mot målen:** ingen dag har komplett näring (frukost, lunch och middag registrerade och alla måltider bekräftade med värden), så snittet kan inte jämföras.')
  } else {
    const delar = [`snitt ${ukcal(j.kcalSnitt ?? 0)}/dag${lageText(j.kcalLage)}`]
    if (j.proteinSnitt !== null) {
      delar.push(`${ugram(j.proteinSnitt)} protein/dag${lageText(j.proteinLage)}${j.proteinDagar < j.kompletta ? ` (${j.proteinDagar} dagar med känt protein)` : ''}`)
    } else {
      delar.push('protein okänt')
    }
    rad(`**Veckan mot målen:** ${j.kompletta} av 7 dagar har komplett näring – ${delar.join(', ')}.`)
  }
  const ofullstandiga = r.dagar.filter((d) => !d.komplett && !d.vantarImorse)
  if (ofullstandiga.length > 0) {
    rad(`Jämförs inte: ${ofullstandiga.map((d) => `${kortDag(d.datum)} (${orsak(d)})`).join(', ')}.`)
  }
  const bortraknade = r.dagar.filter((d) => d.komplett && d.status === 'bortraknad')
  if (bortraknade.length > 0) {
    rad(`Räknas bort ur snittet (markerade dagar): ${bortraknade.map((d) => `${kortDag(d.datum)} (${d.taggar.map((t) => TAGG_NAMN[t.typ].toLowerCase()).join(', ')})`).join(', ')}.`)
  }
  rad('Komplett näring: frukost, lunch och middag är registrerade och alla måltider bekräftade med värden. ”Åts inte” räknas som 0. Extra och alkohol ingår i energin, protein räknas bara från måltiderna.')
  rad('')

  if (r.insikter && r.insikter.length > 0) rad('## Insikter', '', ...r.insikter, '')

  // Vikt
  rad('## Vikt', '')
  const v = r.vikt
  rad(`- Veckomedel: ${v.medel.medel !== null ? `${formateraVikt(v.medel.medel)} kg (${v.medel.antal} vägningar)` : 'saknas – inga vägningar'}`)
  rad(`- Förra veckan: ${v.forraMedel.medel !== null ? `${formateraVikt(v.forraMedel.medel)} kg (${v.forraMedel.antal} vägningar)` : 'saknas'}`)
  const aldre = v.medel.antal === 0 && v.senasteVagning !== null ? ` (inga vägningar i veckan – bygger på äldre vägningar, senast ${formateraDatum(v.senasteVagning, 'kortMedAr')})` : ''
  rad(`- Trendvikt vid veckans slut: ${v.trend !== null ? `${formateraVikt(v.trend)} kg${aldre}` : 'saknas'}`)
  rad(`- Trendens förändring under veckan: ${v.forandring !== null ? forandringstext(v.forandring) : 'kan inte räknas (för få vägningar)'}`)
  rad('')

  // Dag för dag
  rad('## Dag för dag', '')
  rad('| Dag | Vikt | Steg | Sömn | Energi | Hunger | Mättnad | Följde kostplan | Ätet |')
  rad('|---|---|---|---|---|---|---|---|---|')
  for (const d of r.dagar) {
    const l = d.logg
    const steg = l?.steg != null ? `${l.stegStatus === 'uppskattat' ? '≈ ' : ''}${formateraHeltal(l.steg)}` : null
    rad(
      `| ${kortDag(d.datum)} ${formateraDatum(d.datum, 'kort').split(' ').slice(1).join(' ')} | ${cell(l?.vikt != null ? formateraVikt(l.vikt) : null, d.vantarImorse)} | ${cell(steg, d.vantarIgar)} | ${cell(sovn(l), d.vantarImorse)} | ${cell(skala(l?.energi ?? null), d.vantarIgar)} | ${cell(skala(l?.hunger ?? null), d.vantarIgar)} | ${cell(skala(l?.mattnad ?? null), d.vantarIgar)} | ${cell(l?.foljsamhet ? FOLJSAMHET[l.foljsamhet] : null, d.vantarIgar)} | ${d.vantarImorse && d.maltider.length === 0 ? 'väntar' : dagensNaring(d)} |`,
    )
  }
  rad('')

  // Aktivitet
  rad('## Aktivitet', '')
  rad(`- Steg: ${r.steg.medel !== null ? `snitt ${formateraHeltal(Math.round(r.steg.medel / 10) * 10)} per dag (${r.steg.antal} av ${k.kvallsdagar} dagar)` : `saknas (0 av ${k.kvallsdagar} dagar)`}`)
  aktivitet(r, rad)
  rad('')

  // Kost
  rad('## Kost dag för dag', '')
  for (const d of r.dagar) {
    rad(`**${formateraDatum(d.datum, 'lang')}**`)
    if (d.maltider.length === 0) rad('- Inga måltider registrerade')
    for (const m of d.maltider) rad(maltidsrad(m))
    for (const e of d.extra) rad(extrarad(e))
    if (d.naring.alkohol.antal > 0) rad(`- Alkohol totalt: ${alkoholtext(d.naring.alkohol)}`)
    if (d.taggar.length > 0) rad(`- Markerad: ${d.taggar.map((t) => `${TAGG_NAMN[t.typ].toLowerCase()}${t.text ? ` – ${ren(t.text)}` : ''}`).join(', ')}`)
    rad('')
  }

  // Näring
  const n = r.naring
  rad('## Näring under veckan', '')
  rad('Summorna gäller bara ätna måltider med värden. Måltider utan näring räknas aldrig som 0.', '')
  rad(`- Känt (recept och standardmåltider): ${n.kant.antal} måltider, ${ukcal(n.kant.kcal)}, ${ugram(n.kant.protein)} protein${n.kant.proteinOkant > 0 ? ` (protein okänt för ${n.kant.proteinOkant})` : ''}`)
  rad(`- Uppskattat (matsal och äts ute): ${n.uppskattat.antal} måltider, ${ukcal(n.uppskattat.kcal)}, ${ugram(n.uppskattat.protein)} protein${n.uppskattat.proteinOkant > 0 ? ` (protein okänt för ${n.uppskattat.proteinOkant})` : ''}`)
  rad(`- Saknas: ${antal(n.saknas, 'äten måltid', 'ätna måltider')} utan näring`)
  if (n.planerat.antal + n.planerat.saknas > 0) rad(`- Planerat men inte bekräftat: ${n.planerat.antal + n.planerat.saknas} måltider (räknas inte som ätna)`)
  if (n.ejAten > 0) rad(`- Åts inte: ${antal(n.ejAten, 'måltid', 'måltider')} (0 kcal)`)
  rad(`- Extra (snacks, efterrätt, dryck m.m.): ${n.extra.antal > 0 ? `${extratext(n.extra)} · uppskattat` : 'inget registrerat'}`)
  rad(`- Alkohol: ${n.alkohol.antal > 0 ? `${alkoholtext(n.alkohol)} · uppskattat` : 'inget registrerat'}`)
  rad('')

  // Markerade dagar
  rad('## Markerade dagar', '')
  if (r.markerade.length === 0) rad('- Inga')
  for (const t of r.markerade) {
    rad(`- ${ren(taggperiodtext(t))} · ${t.bortraknad ? 'räknas bort från analysen' : 'räknas med'}`)
  }
  rad('')

  // Avvikelser
  rad('## Avvikelser och kommentarer', '')
  if (r.avvikelser.length === 0) rad('- Inga registrerade')
  for (const a of r.avvikelser) rad(`- ${ren(a)}`)
  rad('')

  // Förändringar
  rad('## Förändringar under veckan', '')
  if (r.forandringar.length === 0) rad('- Inga registrerade')
  for (const f of r.forandringar) rad(`- ${kortDag(f.datum)}: ${ren(f.text)}`)
  rad('')

  // Datakvalitet
  const m = k.maltider
  rad('## Datakvalitet', '')
  rad(`- Vikt: ${k.vikt} av ${k.morgondagar} dagar`)
  rad(`- Steg: ${k.steg} av ${k.kvallsdagar} dagar`)
  rad(`- Sömn ${k.sovn} av ${k.morgondagar} · energi ${k.energi} av ${k.kvallsdagar} · hunger ${k.hunger} av ${k.kvallsdagar} · mättnad ${k.mattnad} av ${k.kvallsdagar} · kostplan ${k.foljsamhet} av ${k.kvallsdagar}`)
  rad(`- Måltider: ${m.registrerade} registrerade – ${m.kanda} med känd näring, ${m.uppskattade} uppskattade, ${m.saknas} utan näring${m.ejAtna > 0 ? `, ${m.ejAtna} åts inte` : ''}`)
  if (m.obekraftade > 0) rad(`- ${antal(m.obekraftade, 'planerad måltid', 'planerade måltider')} från passerade dagar är inte bekräftad${m.obekraftade === 1 ? '' : 'e'}`)
  rad(`- Dagar med komplett näring: ${r.jamforelse.kompletta + r.jamforelse.bortraknade} av 7`)
  rad(
    `- Dagstatus: ${k.dagar.komplett} kompletta (vikt och komplett näring), ${k.dagar.delvis} delvis${k.dagar.bortraknad > 0 ? `, ${k.dagar.bortraknad} räknas bort` : ''}`,
  )
  if (k.kvallsdagar < 7) {
    rad(`- ${k.kvallsdagar === 6 ? 'Söndagens' : 'De sista dagarnas'} steg, energi, hunger, mättnad och kostplan registreras morgonen efter och väntar.`)
  }
  rad('')

  if (reflektion.trim()) rad('## Mina reflektioner', '', reflektion.trim(), '')
  if (fragor.trim()) rad('## Frågor till coachen', '', fragor.trim(), '')

  return enkel(ut.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n')
}
