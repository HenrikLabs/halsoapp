/** Första start: välkommen → profil → första program. Allt går att hoppa över. */
import { useState } from 'react'
import { sattMeta, type StadigDatabas } from '../db/databas'
import { begarBestandigLagring } from '../db/lagring'
import { META_ONBOARDING_KLAR, nyttProgram, standardprofil } from '../db/standard'
import { idag, tidpunkt } from '../lib/datum'
import type { Kon, Programtyp } from '../db/typer'
import { Val } from '../komponenter/Val'
import { valideraProfil, valideraProgram, type Profiluppgifter, type Programuppgifter } from './onboardingValidering'

type Steg = 'valkommen' | 'profil' | 'program'

export function Onboarding({ db, onKlar }: { db: StadigDatabas; onKlar: () => void }) {
  const [steg, setSteg] = useState<Steg>('valkommen')
  const [langd, setLangd] = useState('')
  const [fodelsear, setFodelsear] = useState('')
  const [kon, setKon] = useState<Kon | null>(null)
  const [programtyp, setProgramtyp] = useState<Programtyp | null>('viktnedgang')
  const [programnamn, setProgramnamn] = useState('')
  const [start, setStart] = useState(() => idag())
  const [slut, setSlut] = useState('')
  const [fel, setFel] = useState<string | null>(null)
  const [sparar, setSparar] = useState(false)

  async function spara(profil: Profiluppgifter | null, program: Programuppgifter | null) {
    setSparar(true)
    const nu = tidpunkt()
    await db.transaction('rw', [db.profil, db.program, db.handelse, db.meta], async () => {
      await db.profil.put({ ...standardprofil(nu), ...(profil ?? {}), kon: profil ? kon : null })
      if (program) {
        await db.program.put({ ...nyttProgram(crypto.randomUUID(), program.namn, program.startdatum, program.slutdatum, nu), typ: programtyp })
        await db.handelse.add({
          id: crypto.randomUUID(),
          tidpunkt: nu,
          datum: idag(),
          typ: 'program',
          text: `Nytt program: ${program.namn}`,
        })
      }
      await sattMeta(db, META_ONBOARDING_KLAR, true)
    })
    await begarBestandigLagring()
    onKlar()
  }

  function nastaFranProfil() {
    const r = valideraProfil(langd, fodelsear, new Date().getFullYear())
    if (!r.ok) return setFel(r.fel)
    setFel(null)
    setSteg('program')
  }

  function klar() {
    const p = valideraProfil(langd, fodelsear, new Date().getFullYear())
    const r = valideraProgram(programnamn, start, slut)
    if (!r.ok) return setFel(r.fel)
    void spara(p.ok ? p.varde : null, r.varde)
  }

  const hoppaOver = () => void spara(null, null)

  return (
    <div className="onboarding">
      <div className="onboarding-innehall">
        {steg === 'valkommen' && (
          <>
            <img className="logga" src={`${import.meta.env.BASE_URL}pwa-192x192.png`} alt="" />
            <h1>Välkommen till Stadig</h1>
            <p className="brodtext">Ett lugnt verktyg för mat, träning och hälsa – i din egen takt.</p>
            <ul className="punktlista">
              <li>All data sparas bara i den här telefonen. Ingen inloggning, ingen molntjänst.</li>
              <li>Spara en säkerhetskopia varje vecka – annars kan data gå förlorad om telefonen byts eller rensas.</li>
              <li>Allt du fyller i nu kan ändras senare.</li>
            </ul>
          </>
        )}

        {steg === 'profil' && (
          <>
            <p className="steg">Steg 1 av 2</p>
            <h1>Om dig</h1>
            <p className="brodtext" style={{ marginBottom: 24 }}>
              Frivilligt. Lämna tomt om du vill.
            </p>
            <label className="falt">
              <span className="falt-etikett">Längd</span>
              <input
                className="inmatning siffror"
                inputMode="decimal"
                autoComplete="off"
                placeholder="cm"
                value={langd}
                onChange={(e) => setLangd(e.target.value)}
              />
            </label>
            <label className="falt">
              <span className="falt-etikett">Födelseår</span>
              <input
                className="inmatning siffror"
                inputMode="numeric"
                autoComplete="off"
                placeholder="t.ex. 1980"
                value={fodelsear}
                onChange={(e) => setFodelsear(e.target.value)}
              />
            </label>
            <Val
              etikett="Kön"
              alternativ={[
                { varde: 'kvinna', text: 'Kvinna' },
                { varde: 'man', text: 'Man' },
              ]}
              varde={kon}
              onAndra={setKon}
              beskrivning="Används bara för en första uppskattning av förbränningen."
            />
          </>
        )}

        {steg === 'program' && (
          <>
            <p className="steg">Steg 2 av 2</p>
            <h1>Ditt första program</h1>
            <p className="brodtext" style={{ marginBottom: 24 }}>
              Ett program är en period med ett fokus, till exempel ”Vår 2027”. Mål lägger du till senare.
            </p>
            <label className="falt">
              <span className="falt-etikett">Namn</span>
              <input
                className="inmatning"
                autoComplete="off"
                placeholder="t.ex. Vår 2027"
                value={programnamn}
                onChange={(e) => setProgramnamn(e.target.value)}
              />
              <span className="falt-hjalp">Lämna tomt för att vänta med programmet.</span>
            </label>
            <Val
              etikett="Typ"
              alternativ={[
                { varde: 'viktnedgang', text: 'Viktnedgång' },
                { varde: 'stabilisering', text: 'Stabilisering' },
                { varde: 'annat', text: 'Annat' },
              ]}
              varde={programtyp}
              onAndra={setProgramtyp}
              beskrivning="Kan ändras under Inställningar → Mål."
            />
            <label className="falt">
              <span className="falt-etikett">Startdag</span>
              <input className="inmatning" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </label>
            <label className="falt">
              <span className="falt-etikett">Slutdag</span>
              <input className="inmatning" type="date" value={slut} onChange={(e) => setSlut(e.target.value)} />
              <span className="falt-hjalp">Frivilligt. Utan slutdag gäller programmet tills vidare.</span>
            </label>
          </>
        )}

        {fel && (
          <p className="felmeddelande" role="alert">
            {fel}
          </p>
        )}
      </div>

      <div className="knapprad">
        {steg === 'valkommen' && (
          <button type="button" className="knapp knapp-primar knapp-bred" onClick={() => setSteg('profil')}>
            Kom igång
          </button>
        )}
        {steg === 'profil' && (
          <button type="button" className="knapp knapp-primar knapp-bred" onClick={nastaFranProfil}>
            Nästa
          </button>
        )}
        {steg === 'program' && (
          <button type="button" className="knapp knapp-primar knapp-bred" disabled={sparar} onClick={klar}>
            Klar
          </button>
        )}
        <button type="button" className="knapp knapp-text knapp-bred" disabled={sparar} onClick={hoppaOver}>
          Hoppa över
        </button>
      </div>
    </div>
  )
}
