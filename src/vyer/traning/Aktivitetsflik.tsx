/**
 * Utveckling → Aktivitet: stegmål och steg per vecka, progressionsförslag att godkänna,
 * pass vecka för vecka, träningsprogrammet och fysiska tester.
 */
import { useCallback, useState, type FormEvent } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { hashForVy } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { aktivtHuvudprogram } from '../../db/program'
import { avbojProgression, godkannProgression, lasProgressionsbeslut, laggUtProgramPaNytt, sparaTest, taBortTest } from '../../db/traning'
import type { Passmall, Testtyp, Traningsprogram } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonPasstyp, IkonPil, IkonPlus } from '../../komponenter/Ikoner'
import { Stapelgraf } from '../../komponenter/Stapelgraf'
import { Tomt } from '../../komponenter/Tomt'
import { formateraDatum, isoVecka, laggTillDagar, tidpunkt, type Datum } from '../../lib/datum'
import { formateraDecimal, formateraHeltal, tolkaDecimal } from '../../lib/tal'
import { formateraDistans, PASSTYP_TEXT, PASSTYPER } from '../../traning/pass'
import { progressionsforslag, type Progressionsforslag } from '../../traning/progression'
import { aktivitetsvecka, senasteVeckor, testgrupper, TESTTYPER, type Aktivitetsvecka } from '../../traning/statistik'
import { stegmalVid } from '../../traning/stegmal'
import { useAngra } from '../vecka/stod'
import { Stegforslag } from './AktivitetIdag'
import { ovningstext } from './Passblad'

const ANTAL_VECKOR = 8
const VECKODAGAR = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön']

export function Aktivitetsflik({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const data = useFraga(
    useCallback(async () => {
      const fran = senasteVeckor(idag, ANTAL_VECKOR).at(-1) ?? idag
      const [loggar, pass, program, traningsprogram, tester] = await Promise.all([
        db.dagslogg.where('datum').aboveOrEqual(fran).toArray(),
        db.pass.where('datum').aboveOrEqual(fran).toArray(),
        db.program.toArray(),
        db.traningsprogram.toArray(),
        db.fysisktTest.toArray(),
      ])
      const allaPass = await db.pass.where('status').equals('genomford').toArray()
      const aktiva = traningsprogram.filter((p) => !p.arkiverad)
      const beslut = await lasProgressionsbeslut(db, aktiva.flatMap((p) => p.pass.map((m) => m.id)))
      return { loggar, pass, program, aktiva, tester, allaPass, beslut }
    }, [db, idag]),
  )
  const { visa, kvitto } = useAngra(db)
  const [mall, setMall] = useState<{ program: Traningsprogram; mall: Passmall } | null>(null)
  const [nyttTest, setNyttTest] = useState(false)
  if (!data) return null

  const huvud = aktivtHuvudprogram(data.program, idag)
  const igar = laggTillDagar(idag, -1)
  const stegmal = stegmalVid(huvud, igar)
  const malVid = (d: Datum) => stegmalVid(huvud, d)
  const veckor = senasteVeckor(idag, ANTAL_VECKOR).map((m) => aktivitetsvecka(data.loggar, data.pass, m, igar, malVid))
  const forslag = data.aktiva.flatMap((p) => p.pass.flatMap((m) => {
    const f = progressionsforslag(m, data.allaPass, data.beslut[m.id] ?? null)
    return f ? [{ program: p, forslag: f }] : []
  }))

  return (
    <>
      <section className="sektion" aria-labelledby="rubrik-steg">
        <h2 id="rubrik-steg" className="sektionsrubrik">
          Steg per dag, snitt per vecka
        </h2>
        <Stegforslag db={db} idag={idag} programId={huvud?.id ?? null} />
        {veckor.every((v) => v.steg.antal === 0) ? (
          <p className="brodtext svag">Inga steg registrerade de senaste {ANTAL_VECKOR} veckorna. Stegen skrivs in i morgonregistreringen.</p>
        ) : (
        <Stapelgraf
          rubrik="Steg per dag, snitt per vecka"
          mal={stegmal}
          malText={stegmal !== null ? `Streckad linje: stegmålet ${formateraHeltal(stegmal)} per dag` : undefined}
          staplar={[...veckor].reverse().map((v) => ({
            etikett: `v ${isoVecka(v.mandag).vecka}`,
            varde: v.steg.medel,
            ofullstandig: v.steg.antal < Math.min(4, v.steg.dagar),
            beskrivning: `Vecka ${isoVecka(v.mandag).vecka}: ${v.steg.medel === null ? 'saknas' : `${formateraHeltal(Math.round(v.steg.medel / 10) * 10)} steg per dag`}, ${v.steg.antal} av ${v.steg.dagar} dagar`,
          }))}
        />
        )}
        <a className="sektionslank" href={hashForVy('installningar', 'mal')}>
          <span>
            Stegmål: {stegmal === null ? 'inget angivet' : `minst ${formateraHeltal(stegmal)} per dag`}
          </span>
          <IkonPil />
        </a>
      </section>

      {forslag.length > 0 && (
        <section className="sektion" aria-labelledby="rubrik-progression">
          <h2 id="rubrik-progression" className="sektionsrubrik">
            Förslag på progression
          </h2>
          {forslag.map(({ program, forslag: f }) => (
            <Progressionsrad key={f.mallId} db={db} program={program} forslag={f} idag={idag} />
          ))}
        </section>
      )}

      <section className="sektion" aria-labelledby="rubrik-veckor">
        <h2 id="rubrik-veckor" className="sektionsrubrik">
          Vecka för vecka
        </h2>
        <ul className="lista">
          {veckor
            .filter((v, i) => i === 0 || v.steg.antal > 0 || v.genomforda + v.planerade > 0)
            .map((v) => (
              <Veckorad key={v.mandag} v={v} />
            ))}
        </ul>
      </section>

      <section className="sektion" aria-labelledby="rubrik-program">
        <h2 id="rubrik-program" className="sektionsrubrik">
          Träningsprogram
        </h2>
        {data.aktiva.length === 0 ? (
          <Tomt
            rubrik="Inget träningsprogram"
            ikon="promenad"
            handling={
              <a className="knapp knapp-tonal" href={hashForVy('importera')}>
                Importera från coachen
              </a>
            }
          >
            Ett program lägger ut passen i veckan automatiskt. Pass utan program registreras med + Aktivitet på Idag.
          </Tomt>
        ) : (
          data.aktiva.map((p) => <Programgrupp key={p.id} program={p} onMall={(m) => setMall({ program: p, mall: m })} />)
        )}
      </section>

      <section className="sektion" aria-labelledby="rubrik-tester">
        <h2 id="rubrik-tester" className="sektionsrubrik">
          Fysiska tester
        </h2>
        <Tester tester={data.tester} onTaBort={(id) => void taBortTest(db, id).then((a) => visa('Borttaget', a))} />
        <button type="button" className="knapp knapp-tonal aktivitetsknapp" onClick={() => setNyttTest(true)}>
          <IkonPlus /> Test
        </button>
      </section>

      {mall && <Passmallblad db={db} program={mall.program} mall={mall.mall} idag={idag} onStang={() => setMall(null)} />}
      {nyttTest && (
        <Testblad
          db={db}
          idag={idag}
          onStang={() => setNyttTest(false)}
          onSparad={(a) => {
            setNyttTest(false)
            visa('Testet är sparat', a)
          }}
        />
      )}
      {kvitto}
    </>
  )
}

function Veckorad({ v }: { v: Aktivitetsvecka }) {
  const typer = PASSTYPER.filter((t) => v.perTyp[t])
  return (
    <li className="veckorad">
      <div className="radtext siffror">
        <strong>Vecka {isoVecka(v.mandag).vecka}</strong>
        <small>
          Steg: {v.steg.medel === null ? `saknas (0 av ${v.steg.dagar} dagar)` : `${formateraHeltal(Math.round(v.steg.medel / 10) * 10)} per dag, ${v.steg.antal} av ${v.steg.dagar} dagar`}
          {v.stegmal && ` · målet nått ${v.stegmal.nadda} av ${v.stegmal.kanda}`}
        </small>
        <small>
          {v.genomforda === 0 ? 'Inga genomförda pass' : `${v.genomforda} pass · ${v.minuter} min`}
          {v.planerade > 0 && ` · ${v.planerade} planerade`}
        </small>
        {typer.length > 0 && (
          <small>
            {typer
              .map((t) => {
                const s = v.perTyp[t]!
                return `${PASSTYP_TEXT[t]} ${s.antal}${s.km > 0 ? ` (${formateraDistans(s.km, t === 'simning')})` : ''}`
              })
              .join(' · ')}
          </small>
        )}
      </div>
    </li>
  )
}

function Progressionsrad({ db, program, forslag, idag }: { db: StadigDatabas; program: Traningsprogram; forslag: Progressionsforslag; idag: Datum }) {
  return (
    <div className="forslag" role="group" aria-label={`Förslag för ${forslag.fore.namn}`}>
      <p>
        <strong>{forslag.fore.namn}</strong> har känts lätt eller måttligt de tre senaste gångerna. Förslag:
      </p>
      <ul className="forslagslista">
        {forslag.andringar.map((a) => (
          <li key={a} className="siffror">
            {a}
          </li>
        ))}
      </ul>
      <div className="knapprad">
        <button type="button" className="knapp knapp-primar knapp-liten" onClick={() => void godkannProgression(db, program.id, forslag, idag)}>
          Godkänn
        </button>
        <button type="button" className="knapp knapp-text knapp-liten" onClick={() => void avbojProgression(db, forslag.mallId, idag)}>
          Inte nu
        </button>
      </div>
    </div>
  )
}

function Programgrupp({ program, onMall }: { program: Traningsprogram; onMall: (m: Passmall) => void }) {
  return (
    <>
      <p className="brodtext svag siffror">
        <strong>{program.namn}</strong>
        {program.startdatum && ` · från ${formateraDatum(program.startdatum, 'kort')}`}
        {program.slutdatum && ` till ${formateraDatum(program.slutdatum, 'kort')}`}
      </p>
      <ul className="lista">
        {program.pass.map((m) => (
          <li key={m.id}>
            <button type="button" className="listrad" onClick={() => onMall(m)}>
              <span className="radikon">
                <IkonPasstyp typ={m.typ} />
              </span>
              <span className="radtext">
                {m.namn}
                <small className="siffror">
                  {m.veckodagar.map((d) => VECKODAGAR[d - 1]).join(', ') || 'ingen dag'}
                  {m.varaktighetMin !== null && ` · ${m.varaktighetMin} min`}
                  {m.ovningar.length > 0 && ` · ${m.ovningar.length} övningar`}
                </small>
              </span>
              <IkonPil />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Ändra ett pass i programmet: namn, dagar och tid. Kommande planerade pass läggs ut på nytt. */
function Passmallblad({ db, program, mall, idag, onStang }: { db: StadigDatabas; program: Traningsprogram; mall: Passmall; idag: Datum; onStang: () => void }) {
  const [namn, setNamn] = useState(mall.namn)
  const [dagar, setDagar] = useState(mall.veckodagar)
  const [minuter, setMinuter] = useState(mall.varaktighetMin === null ? '' : String(mall.varaktighetMin))
  const [fel, setFel] = useState<string | null>(null)
  const [avsluta, setAvsluta] = useState(false)

  async function spara(e: FormEvent) {
    e.preventDefault()
    const m = tolkaDecimal(minuter)
    if (!namn.trim()) return setFel('Skriv ett namn.')
    if (!m.ok || (m.varde !== null && (!Number.isInteger(m.varde) || m.varde < 1 || m.varde > 600))) return setFel('Ange tiden i hela minuter.')
    const nu = tidpunkt()
    const ny: Traningsprogram = {
      ...program,
      pass: program.pass.map((x) => (x.id === mall.id ? { ...x, namn: namn.trim(), veckodagar: [...dagar].sort((a, b) => a - b), varaktighetMin: m.varde } : x)),
      andrad: nu,
    }
    await db.traningsprogram.put(ny)
    const mandag = senasteVeckor(idag, 1)[0] ?? idag
    await laggUtProgramPaNytt(db, ny, idag, [mandag, laggTillDagar(mandag, 7)], nu)
    onStang()
  }

  async function avslutaProgram() {
    const nu = tidpunkt()
    await db.transaction('rw', [db.traningsprogram, db.pass, db.handelse], async () => {
      await db.traningsprogram.put({ ...program, arkiverad: true, slutdatum: program.slutdatum && program.slutdatum < idag ? program.slutdatum : laggTillDagar(idag, -1), andrad: nu })
      const mallar = new Set(program.pass.map((x) => x.id))
      const kommande = await db.pass.where('datum').aboveOrEqual(idag).filter((p) => p.status === 'planerad' && p.passmallId !== null && mallar.has(p.passmallId)).primaryKeys()
      await db.pass.bulkDelete(kommande)
      await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum: idag, typ: 'traning', text: `Avslutat träningsprogram: ${program.namn}` })
    })
    onStang()
  }

  return (
    <Blad rubrik={mall.namn} onStang={onStang}>
      <form onSubmit={(e) => void spara(e)} noValidate>
        {mall.ovningar.length > 0 && (
          <ul className="lista ovningar">
            {mall.ovningar.map((o, i) => (
              <li key={i} className="rad">
                <span>{o.namn}</span>
                <span className="svag siffror">{ovningstext(o)}</span>
              </li>
            ))}
          </ul>
        )}
        <label className="falt">
          <span className="falt-etikett">Namn</span>
          <input className="inmatning" value={namn} onChange={(e) => setNamn(e.target.value)} />
        </label>
        <fieldset className="val">
          <legend className="falt-etikett">Dagar</legend>
          <div className="val-knappar">
            {VECKODAGAR.map((d, i) => (
              <button
                key={d}
                type="button"
                className="val-knapp"
                aria-pressed={dagar.includes(i + 1)}
                onClick={() => setDagar((x) => (x.includes(i + 1) ? x.filter((y) => y !== i + 1) : [...x, i + 1]))}
              >
                {d}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="falt">
          <span className="falt-etikett">Tid (minuter)</span>
          <input className="inmatning siffror" inputMode="numeric" value={minuter} onChange={(e) => setMinuter(e.target.value)} />
        </label>
        <p className="falt-hjalp">Typ: {PASSTYP_TEXT[mall.typ]}. Övningar ändras genom att importera programmet på nytt från coachen.</p>
        {fel && (
          <p className="felmeddelande" role="alert">
            {fel}
          </p>
        )}
        <div className="knapprad">
          {avsluta ? (
            <button type="button" className="knapp knapp-fara" onClick={() => void avslutaProgram()}>
              Avsluta {program.namn} – genomförda pass finns kvar
            </button>
          ) : (
            <button type="button" className="knapp knapp-text knapp-fara-text" onClick={() => setAvsluta(true)}>
              Avsluta programmet
            </button>
          )}
        </div>
        <div className="blad-fot">
          <button type="submit" className="knapp knapp-primar knapp-bred">
            Spara
          </button>
        </div>
      </form>
    </Blad>
  )
}

function Tester({ tester, onTaBort }: { tester: Parameters<typeof testgrupper>[0]; onTaBort: (id: string) => void }) {
  const [oppen, setOppen] = useState<string | null>(null)
  const grupper = testgrupper(tester)
  if (grupper.length === 0) return <p className="brodtext svag">Inga tester än. Ett enkelt test med 4–8 veckors mellanrum visar hur kapaciteten utvecklas.</p>
  return (
    <ul className="lista">
      {grupper.map((g) => {
        const senaste = g.serie.at(-1)!
        const forra = g.serie.at(-2)
        const nyckel = `${g.typ}:${g.namn}`
        return (
          <li key={nyckel}>
            <button type="button" className="listrad" aria-expanded={oppen === nyckel} onClick={() => setOppen(oppen === nyckel ? null : nyckel)}>
              <span className="radtext siffror">
                {g.namn}
                <small>
                  {formateraDatum(senaste.datum, 'kort')}
                  {forra && ` · förra ${testvarde(forra.varde, g.enhet)} (${formateraDatum(forra.datum, 'kort')})`}
                </small>
              </span>
              <strong className="siffror">{testvarde(senaste.varde, g.enhet)}</strong>
            </button>
            {oppen === nyckel && (
              <ul className="lista dagar">
                {[...g.serie].reverse().map((t) => (
                  <li key={t.id} className="testrad siffror">
                    <span>{formateraDatum(t.datum, 'kortMedAr')}</span>
                    <span>{testvarde(t.varde, g.enhet)}</span>
                    <button type="button" className="knapp knapp-text knapp-liten knapp-fara-text" onClick={() => onTaBort(t.id)}>
                      Ta bort
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}

const testvarde = (v: number, enhet: string | null) => `${formateraDecimal(v, Number.isInteger(v) ? 0 : 1)}${enhet ? ` ${enhet}` : ''}`

const TESTVAL = [...(Object.keys(TESTTYPER) as Exclude<Testtyp, 'annat'>[]), 'annat' as const]

function Testblad({ db, idag, onStang, onSparad }: { db: StadigDatabas; idag: Datum; onStang: () => void; onSparad: (a: Awaited<ReturnType<typeof sparaTest>>) => void }) {
  const [typ, setTyp] = useState<Testtyp>('armhavningar')
  const [namn, setNamn] = useState('')
  const [enhet, setEnhet] = useState('')
  const [varde, setVarde] = useState('')
  const [datum, setDatum] = useState(idag)
  const [fel, setFel] = useState<string | null>(null)
  const beskrivning = typ === 'annat' ? null : TESTTYPER[typ]

  async function spara(e: FormEvent) {
    e.preventDefault()
    const t = tolkaDecimal(varde)
    if (typ === 'annat' && !namn.trim()) return setFel('Skriv vad du har testat.')
    if (!t.ok || t.varde === null || t.varde < 0 || t.varde > 100_000) return setFel('Skriv resultatet som ett tal.')
    if (datum > idag) return setFel('Datumet kan inte vara i framtiden.')
    onSparad(await sparaTest(db, datum, typ, beskrivning?.namn ?? namn.trim(), t.varde, beskrivning?.enhet ?? (enhet.trim() || null)))
  }

  return (
    <Blad rubrik="Nytt test" onStang={onStang}>
      <form onSubmit={(e) => void spara(e)} noValidate>
        <ul className="meny-lista testval">
          {TESTVAL.map((t) => (
            <li key={t}>
              <button type="button" aria-pressed={typ === t} onClick={() => setTyp(t)}>
                <span>
                  {t === 'annat' ? 'Eget test' : TESTTYPER[t].namn}
                  {typ === t && t !== 'annat' && <small>{TESTTYPER[t].instruktion}</small>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {typ === 'annat' && (
          <div className="faltpar">
            <label className="falt">
              <span className="falt-etikett">Test</span>
              <input className="inmatning" value={namn} onChange={(e) => setNamn(e.target.value)} />
            </label>
            <label className="falt">
              <span className="falt-etikett">Enhet</span>
              <input className="inmatning" value={enhet} placeholder="t.ex. st, s, m" onChange={(e) => setEnhet(e.target.value)} />
            </label>
          </div>
        )}
        <div className="faltpar">
          <label className="falt">
            <span className="falt-etikett">Resultat{beskrivning ? ` (${beskrivning.enhet})` : ''}</span>
            <input className="inmatning siffror" inputMode="decimal" value={varde} onChange={(e) => setVarde(e.target.value)} />
          </label>
          <label className="falt">
            <span className="falt-etikett">Datum</span>
            <input className="inmatning" type="date" value={datum} max={idag} onChange={(e) => e.target.value && setDatum(e.target.value)} />
          </label>
        </div>
        {fel && (
          <p className="felmeddelande" role="alert">
            {fel}
          </p>
        )}
        <div className="blad-fot">
          <button type="submit" className="knapp knapp-primar knapp-bred">
            Spara
          </button>
        </div>
      </form>
    </Blad>
  )
}
