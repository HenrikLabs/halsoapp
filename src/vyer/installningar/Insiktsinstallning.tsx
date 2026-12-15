/**
 * Delarna av Inställningar → Mål som insikterna bygger på: programtyp, målvikt, stabiliseringsband,
 * golv för energimålet, milstolpar och uppgifter för förbränningen (kön, födelseår, längd).
 */
import { useCallback, useState } from 'react'
import { useFraga } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { lasInsiktsinstallningar, sparaInsiktsinstallningar } from '../../db/forslag'
import { sparaKroppsuppgifter, sparaMalvikt, sparaProgramtyp } from '../../db/mal'
import { malVid } from '../../db/program'
import type { Kon, Profil, Program, Programtyp } from '../../db/typer'
import { Val } from '../../komponenter/Val'
import { STABILISERING_BAND_KG } from '../../insikter/konstanter'
import { GOLV_MAX, GOLV_MIN, type Insiktsinstallningar } from '../../insikter/installningar'
import { formateraDecimal } from '../../lib/tal'
import { valideraBand, valideraGolv, valideraMalvikt, valideraProfil } from '../onboardingValidering'

const PROGRAMTYPER: { varde: Programtyp; text: string }[] = [
  { varde: 'viktnedgang', text: 'Viktnedgång' },
  { varde: 'stabilisering', text: 'Stabilisering' },
  { varde: 'annat', text: 'Annat' },
]

const KON: { varde: Kon; text: string }[] = [
  { varde: 'kvinna', text: 'Kvinna' },
  { varde: 'man', text: 'Man' },
]

const kg = (v: number | null) => (v === null ? '' : formateraDecimal(v, 1))

function Besked({ fel, meddelande }: { fel: string | null; meddelande: string | null }) {
  if (fel)
    return (
      <p className="ruta" role="alert">
        {fel}
      </p>
    )
  if (meddelande)
    return (
      <p className="ruta ruta-info" role="status">
        {meddelande}
      </p>
    )
  return null
}

export function Programinstallning({ db, program, datum, iBlad = false }: { db: StadigDatabas; program: Program; datum: string; iBlad?: boolean }) {
  const [typ, setTyp] = useState<Programtyp | null>(program.typ)
  const [malvikt, setMalvikt] = useState(kg(malVid(program, 'vikt', datum)?.varde ?? null))
  const [band, setBand] = useState(kg(program.stabiliseringsbandKg))
  const [fel, setFel] = useState<string | null>(null)
  const [meddelande, setMeddelande] = useState<string | null>(null)

  async function spara() {
    const m = valideraMalvikt(malvikt)
    const b = valideraBand(band)
    if (!m.ok) return setFel(m.fel)
    if (!b.ok) return setFel(b.fel)
    setFel(null)
    const bandKg = typ === 'stabilisering' ? (b.varde ?? STABILISERING_BAND_KG) : program.stabiliseringsbandKg
    const a = await sparaProgramtyp(db, program.id, typ, bandKg, datum)
    const c = await sparaMalvikt(db, program.id, m.varde, datum)
    if (typ === 'stabilisering' && b.varde === null) setBand(kg(STABILISERING_BAND_KG))
    setMeddelande(a || c ? 'Sparat.' : 'Inget ändrades.')
  }

  return (
    <section className={iBlad ? undefined : 'sektion'} aria-label="Program och målvikt">
      {!iBlad && <h2 className="sektionsrubrik">Program och målvikt</h2>}
      <Val
        etikett="Programtyp"
        alternativ={PROGRAMTYPER}
        varde={typ}
        onAndra={(v) => {
          setTyp(v)
          setMeddelande(null)
        }}
        beskrivning="Styr vilka insikter som visas: takt och prognos vid viktnedgång, bandet vid stabilisering."
      />
      <label className="falt">
        <span className="falt-etikett">Målvikt (kg)</span>
        <input className="inmatning siffror" inputMode="decimal" autoComplete="off" value={malvikt} onChange={(e) => setMalvikt(e.target.value)} />
        <span className="falt-hjalp">Tomt = ingen målvikt. En ändrad målvikt gäller från i dag.</span>
      </label>
      {typ === 'stabilisering' && (
        <label className="falt">
          <span className="falt-etikett">Stabiliseringsband (± kg)</span>
          <input
            className="inmatning siffror"
            inputMode="decimal"
            autoComplete="off"
            placeholder={kg(STABILISERING_BAND_KG)}
            value={band}
            onChange={(e) => setBand(e.target.value)}
          />
          <span className="falt-hjalp">Hur mycket trenden får variera kring målvikten. Förval {kg(STABILISERING_BAND_KG)} kg.</span>
        </label>
      )}
      <Besked fel={fel} meddelande={meddelande} />
      <button type="button" className="knapp knapp-tonal knapp-bred" onClick={() => void spara()}>
        Spara program och målvikt
      </button>
    </section>
  )
}

export function Forslagsinstallning({ db, iBlad = false }: { db: StadigDatabas; iBlad?: boolean }) {
  const sparat = useFraga(useCallback(() => lasInsiktsinstallningar(db), [db]))
  if (!sparat) return null
  return <Forslagsformular key={`${sparat.golvKcal}-${sparat.milstolpar}`} db={db} sparat={sparat} iBlad={iBlad} />
}

function Forslagsformular({ db, sparat, iBlad }: { db: StadigDatabas; sparat: Insiktsinstallningar; iBlad: boolean }) {
  const [golv, setGolv] = useState(String(sparat.golvKcal))
  const [fel, setFel] = useState<string | null>(null)
  const [meddelande, setMeddelande] = useState<string | null>(null)
  return (
    <section className={iBlad ? undefined : 'sektion'} aria-label="Insikter och förslag">
      {!iBlad && <h2 className="sektionsrubrik">Insikter och förslag</h2>}
      <label className="falt">
        <span className="falt-etikett">Golv för energimålet (kcal per dag)</span>
        <input className="inmatning siffror" inputMode="numeric" autoComplete="off" value={golv} onChange={(e) => setGolv(e.target.value)} />
        <span className="falt-hjalp">Förslag sänker aldrig energimålet under golvet. Lägst 1 500, som också är förvalet.</span>
      </label>
      <Val
        etikett="Milstolpar"
        alternativ={[
          { varde: 'pa', text: 'Visa' },
          { varde: 'av', text: 'Visa inte' },
        ]}
        varde={sparat.milstolpar ? 'pa' : 'av'}
        onAndra={(v) => void sparaInsiktsinstallningar(db, { ...sparat, milstolpar: v !== 'av' })}
        beskrivning="Under Insikter och i söndagsgenomgången."
      />
      <Besked fel={fel} meddelande={meddelande} />
      <button
        type="button"
        className="knapp knapp-tonal knapp-bred"
        onClick={async () => {
          const g = valideraGolv(golv.replace(/\s/g, ''), GOLV_MIN, GOLV_MAX)
          if (!g.ok) return setFel(g.fel)
          setFel(null)
          await sparaInsiktsinstallningar(db, { ...sparat, golvKcal: g.varde })
          setMeddelande(g.varde === sparat.golvKcal ? 'Inget ändrades.' : 'Sparat.')
        }}
      >
        Spara golvet
      </button>
    </section>
  )
}

export function Kroppsinstallning({ db, iBlad = false }: { db: StadigDatabas; iBlad?: boolean }) {
  const profil = useFraga(useCallback(() => db.profil.get('profil').then((p) => p ?? null), [db]))
  if (profil === undefined) return null
  return <Kroppsformular key={profil?.andrad ?? 'ny'} db={db} profil={profil} iBlad={iBlad} />
}

function Kroppsformular({ db, profil, iBlad }: { db: StadigDatabas; profil: Profil | null; iBlad: boolean }) {
  const [kon, setKon] = useState<Kon | null>(profil?.kon ?? null)
  const [fodelsear, setFodelsear] = useState(profil?.fodelsear?.toString() ?? '')
  const [langd, setLangd] = useState(profil?.langdCm?.toString() ?? '')
  const [fel, setFel] = useState<string | null>(null)
  const [meddelande, setMeddelande] = useState<string | null>(null)
  return (
    <section className={iBlad ? undefined : 'sektion'} aria-label="Uppgifter för förbränningen">
      {!iBlad && <h2 className="sektionsrubrik">Uppgifter för förbränningen</h2>}
      <p className="brodtext svag">Frivilligt. Ger en första uppskattning av förbränningen innan det finns egen data. Sparas bara i telefonen.</p>
      <Val etikett="Kön" alternativ={KON} varde={kon} onAndra={setKon} />
      <label className="falt">
        <span className="falt-etikett">Födelseår</span>
        <input className="inmatning siffror" inputMode="numeric" autoComplete="off" value={fodelsear} onChange={(e) => setFodelsear(e.target.value)} />
      </label>
      <label className="falt">
        <span className="falt-etikett">Längd (cm)</span>
        <input className="inmatning siffror" inputMode="decimal" autoComplete="off" value={langd} onChange={(e) => setLangd(e.target.value)} />
      </label>
      <Besked fel={fel} meddelande={meddelande} />
      <button
        type="button"
        className="knapp knapp-tonal knapp-bred"
        onClick={async () => {
          const r = valideraProfil(langd, fodelsear, new Date().getFullYear())
          if (!r.ok) return setFel(r.fel)
          setFel(null)
          await sparaKroppsuppgifter(db, { kon, ...r.varde })
          setMeddelande('Sparat.')
        }}
      >
        Spara uppgifterna
      </button>
    </section>
  )
}
