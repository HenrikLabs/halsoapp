/**
 * Utveckling → Aktivitet (designrunda 2, 9.10): veckans stegsnitt som huvudbudskap med staplar,
 * nyckeltal för pass, förslag, fysiska tester och rader med pil till vecka för vecka,
 * träningsprogrammet och stegmålet.
 */
import { useCallback, useState, type FormEvent } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { hashForVy } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { aktivtHuvudprogram } from '../../db/program'
import { avbojProgression, godkannProgression, lasProgressionsbeslut, lasStegforslagAvbojt, laggUtProgramPaNytt, sparaTest, taBortTest } from '../../db/traning'
import type { Pass, Passmall, Testtyp, Traningsprogram } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { Ikon, IkonPasstyp, IkonPil } from '../../komponenter/Ikoner'
import { Avsnitt, Huvudbudskap, Lank, Nyckeltal, Radlank, Status, Statusrad } from '../../komponenter/Byggstenar'
import { Stapelgraf } from '../../komponenter/Stapelgraf'
import { Tomt } from '../../komponenter/Tomt'
import { formateraDatum, isoVecka, laggTillDagar, tidpunkt, type Datum } from '../../lib/datum'
import { formateraDecimal, formateraHeltal, tolkaDecimal } from '../../lib/tal'
import { formateraDistans, misstanktGenomfort, passdetaljer, PASSTYP_TEXT, PASSTYPER } from '../../traning/pass'
import { progressionsforslag, type Progressionsforslag } from '../../traning/progression'
import { aktivitetsvecka, senasteVeckor, testgrupper, TESTTYPER, type Aktivitetsvecka } from '../../traning/statistik'
import { forslagITur } from '../../traning/forslag'
import { stegforslag, stegmalVid } from '../../traning/stegmal'
import { useAngra } from '../vecka/stod'
import { Stegforslagskort } from './Stegforslag'
import { ovningstext, Passblad } from './Passblad'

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
      const [beslut, stegAvbojt] = await Promise.all([
        lasProgressionsbeslut(db, aktiva.flatMap((p) => p.pass.map((m) => m.id))),
        lasStegforslagAvbojt(db),
      ])
      return { loggar, pass, program, aktiva, tester, allaPass, beslut, stegAvbojt }
    }, [db, idag]),
  )
  const { visa, kvitto } = useAngra(db)
  const [mall, setMall] = useState<{ program: Traningsprogram; mall: Passmall } | null>(null)
  const [nyttTest, setNyttTest] = useState(false)
  const [blad, setBlad] = useState<'veckor' | 'program' | 'granska' | null>(null)
  const [granskas, setGranskas] = useState<Pass | null>(null)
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
  // Ett förslag i taget, som i Insikter: nästa visas när det första är besvarat.
  const steg = huvud ? stegforslag(huvud, data.loggar.filter((l) => l.datum >= laggTillDagar(idag, -14) && l.datum < idag), idag, data.stegAvbojt) : null
  const iTur = forslagITur(steg, forslag)

  // Veckan som visas stort: den här veckan, eller förra veckan på måndagen innan någon dag har räknats.
  const visad = veckor[0] && veckor[0].steg.dagar > 0 ? veckor[0] : (veckor[1] ?? veckor[0])
  const nu = veckor[0]
  const visadMedel = visad?.steg.medel ?? null
  const senasteSim = data.allaPass
    .filter((p) => p.typ === 'simning' && p.distansKm !== null)
    .sort((a, b) => (a.datum < b.datum ? -1 : 1))
    .at(-1)
  const passAv = nu ? nu.genomforda + nu.planerade : 0
  // D1: äldre pass som markerades som genomförda innan dagen kom. Flaggas, ändras inte.
  const attGranska = data.allaPass.filter(misstanktGenomfort).sort((a, b) => a.datum.localeCompare(b.datum))
  const antalProgrampass = data.aktiva.reduce((n, p) => n + p.pass.length, 0)

  return (
    <>
      <Huvudbudskap
        ikon="steg"
        etikett={`Steg per dag, ${visad === nu ? 'den här veckan' : 'förra veckan'}`}
        tal={visadMedel === null ? '–' : formateraHeltal(Math.round(visadMedel / 10) * 10)}
        enhet="steg"
      >
        <Statusrad>
          {stegmal !== null && <Status ikon="mal">mål {formateraHeltal(stegmal)}</Status>}
          {visad?.stegmal && (
            <Status ikon={visad.stegmal.nadda > 0 ? 'klar' : 'info'} ton="data">
              nått {visad.stegmal.nadda} av {visad.stegmal.kanda} dagar
            </Status>
          )}
          {visad && visadMedel === null && <Status ton="svag">Inga steg registrerade</Status>}
        </Statusrad>
        {veckor.some((v) => v.steg.antal > 0) ? (
          <Stapelgraf
            rubrik="Steg per dag, snitt per vecka"
            mal={stegmal}
            staplar={[...veckor].reverse().map((v) => ({
              etikett: `v${isoVecka(v.mandag).vecka}`,
              varde: v.steg.medel,
              ofullstandig: v.steg.antal < Math.min(4, v.steg.dagar),
              aktuell: v.mandag === visad?.mandag,
              beskrivning: `Vecka ${isoVecka(v.mandag).vecka}: ${v.steg.medel === null ? 'saknas' : `${formateraHeltal(Math.round(v.steg.medel / 10) * 10)} steg per dag`}, ${v.steg.antal} av ${v.steg.dagar} dagar`,
            }))}
          />
        ) : (
          <p className="kort-text">Stegen skrivs in i morgonregistreringen. Staplarna visar snittet per vecka de senaste {ANTAL_VECKOR} veckorna.</p>
        )}
        {stegmal !== null && veckor.some((v) => v.steg.antal > 0) && (
          <div className="forklaring" aria-hidden="true">
            <span>
              <i className="fk-streck" />
              stegmål
            </span>
            <span>
              <i className="fk-fyll fk-dampad" />
              få dagar med steg
            </span>
          </div>
        )}
      </Huvudbudskap>

      <Nyckeltal
        className="sektion-nara"
        celler={[
          { ikon: 'pass', rubrik: 'Pass', varde: nu ? (passAv > 0 ? `${nu.genomforda} av ${passAv}` : String(nu.genomforda)) : null, etikett: 'den här veckan' },
          { ikon: 'tid', rubrik: 'Tid', varde: nu && nu.genomforda > 0 ? formateraHeltal(nu.minuter) : nu ? '0' : null, enhet: 'min', etikett: 'träning den här veckan' },
          senasteSim
            ? { ikon: 'simning', rubrik: 'Simning', varde: formateraDistans(senasteSim.distansKm!, true), etikett: `senast ${formateraDatum(senasteSim.datum, 'kort')}`, bred: true }
            : { ikon: 'simning', rubrik: 'Simning', varde: null, etikett: 'inget simpass än', bred: true },
        ]}
      />

      {iTur.visas && (
        <Avsnitt id="forslag" titel="Förslag">
          {iTur.visas.typ === 'steg' && huvud
            ? <Stegforslagskort db={db} idag={idag} programId={huvud.id} forslag={iTur.visas.forslag} />
            : iTur.visas.typ === 'progression' && (
              <Progressionsrad db={db} program={iTur.visas.forslag.program} forslag={iTur.visas.forslag.forslag} idag={idag} />
            )}
          {iTur.vantar > 0 && (
            <p className="fotnot">
              {iTur.vantar === 1 ? 'Ett förslag till väntar' : `${iTur.vantar} förslag till väntar`}. Det visas när du har svarat på det här.
            </p>
          )}
        </Avsnitt>
      )}

      <Avsnitt
        id="tester"
        titel="Fysiska tester"
        hoger={
          <Lank onClick={() => setNyttTest(true)} ikon="plus" ikonForst>
            Test
          </Lank>
        }
      >
        <Tester tester={data.tester} onTaBort={(id) => void taBortTest(db, id).then((a) => visa('Borttaget', a))} />
      </Avsnitt>

      <Avsnitt id="mer" titel="Mer">
        <ul className="lista radlista radlista-kort">
          {attGranska.length > 0 && (
            <li>
              <Radlank
                ikon="pass"
                titel={`${attGranska.length} pass att granska`}
                sub={<span className="varningstext">Markerade som genomförda innan dagen kom</span>}
                pil="hogre"
                onClick={() => setBlad('granska')}
              />
            </li>
          )}
          <li>
            <Radlank ikon="kalender" titel="Vecka för vecka" sub="Steg, pass och minuter" pil="hogre" onClick={() => setBlad('veckor')} />
          </li>
          <li>
            <Radlank
              ikon="program"
              titel="Träningsprogram"
              sub={data.aktiva.length === 0 ? 'Inget program' : `${data.aktiva.map((p) => p.namn).join(', ')} · ${antalProgrampass} pass`}
              pil="hogre"
              onClick={() => setBlad('program')}
            />
          </li>
          <li>
            <Radlank
              ikon="steg"
              titel="Stegmål"
              sub={stegmal === null ? 'Inget angivet' : `Minst ${formateraHeltal(stegmal)} per dag`}
              pil="hogre"
              href={hashForVy('installningar', 'mal')}
            />
          </li>
        </ul>
      </Avsnitt>

      {blad === 'veckor' && (
        <Blad rubrik="Vecka för vecka" onStang={() => setBlad(null)}>
          <ul className="lista aktivitetsveckor">
            {veckor
              .filter((v, i) => i === 0 || v.steg.antal > 0 || v.genomforda + v.planerade > 0)
              .map((v) => (
                <Veckorad key={v.mandag} v={v} />
              ))}
          </ul>
          <p className="fotnot">Steg: snitt per dag och antal dagar med steg. Ofullständiga veckor räknas på de dagar som finns.</p>
        </Blad>
      )}
      {blad === 'granska' && (
        <Blad rubrik="Pass att granska" onStang={() => setBlad(null)}>
          <p className="falt-hjalp">Passen markerades som genomförda innan dagen hade kommit. Inget har ändrats. Öppna ett pass för att spara, ändra eller ta bort det.</p>
          <ul className="lista radlista blad-val">
            {attGranska.map((p) => (
              <li key={p.id}>
                <Radlank
                  ikon="pass"
                  titel={p.namn}
                  sub={[formateraDatum(p.datum, 'kort'), ...passdetaljer(p)].join(' · ')}
                  pil="hogre"
                  onClick={() => {
                    setBlad(null)
                    setGranskas(p)
                  }}
                />
              </li>
            ))}
          </ul>
        </Blad>
      )}
      {granskas && (
        <Passblad
          db={db}
          lage={{ sort: 'befintligt', pass: granskas, idag }}
          onStang={() => setGranskas(null)}
          onSparad={(text, andringar) => {
            setGranskas(null)
            visa(text, andringar)
          }}
        />
      )}
      {blad === 'program' && (
        <Blad rubrik="Träningsprogram" onStang={() => setBlad(null)}>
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
              Ett program lägger ut passen i veckan automatiskt. Pass utan program registreras med + Lägg till → Aktivitet.
            </Tomt>
          ) : (
            data.aktiva.map((p) => (
              <Programgrupp
                key={p.id}
                program={p}
                onMall={(m) => {
                  setBlad(null)
                  setMall({ program: p, mall: m })
                }}
              />
            ))
          )}
        </Blad>
      )}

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
    <li className="aktivitetsvecka">
      <div className="aktivitetsvecka-rad siffror">
        <strong>v {isoVecka(v.mandag).vecka}</strong>
        <span>
          {v.steg.medel === null ? '–' : formateraHeltal(Math.round(v.steg.medel / 10) * 10)}
          <small> steg/dag</small>
        </span>
        <span>
          {v.genomforda}
          <small> pass</small>
        </span>
        <span>
          {v.minuter}
          <small> min</small>
        </span>
      </div>
      <small className="aktivitetsvecka-sub siffror">
        {`steg ${v.steg.antal} av ${v.steg.dagar} dagar`}
        {v.stegmal && ` · målet nått ${v.stegmal.nadda} av ${v.stegmal.kanda}`}
        {v.planerade > 0 && ` · ${v.planerade} planerade`}
        {typer.length > 0 &&
          ` · ${typer
            .map((t) => {
              const s = v.perTyp[t]!
              return `${PASSTYP_TEXT[t]} ${s.antal}${s.km > 0 ? ` (${formateraDistans(s.km, t === 'simning')})` : ''}`
            })
            .join(' · ')}`}
      </small>
    </li>
  )
}

function Progressionsrad({ db, program, forslag, idag }: { db: StadigDatabas; program: Traningsprogram; forslag: Progressionsforslag; idag: Datum }) {
  return (
    <div className="forslag" role="group" aria-label={`Förslag för ${forslag.fore.namn}`}>
      <div className="forslag-huvud">
        <Ikon namn="forslag" />
        <p className="forslag-rubrik">{forslag.fore.namn}</p>
      </div>
      <p className="forslag-text">Har känts lätt eller måttligt de tre senaste gångerna. Förslag:</p>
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
  if (grupper.length === 0) return <p className="kort kort-text svag">Inga tester än. Ett enkelt test med 4–8 veckors mellanrum visar hur kapaciteten utvecklas.</p>
  return (
    <ul className="lista radlista-kort testlista">
      {grupper.map((g) => {
        const senaste = g.serie.at(-1)!
        const nyckel = `${g.typ}:${g.namn}`
        const tal = (v: number) => formateraDecimal(v, Number.isInteger(v) ? 0 : 1)
        return (
          <li key={nyckel}>
            <button type="button" className="testrad-knapp" aria-expanded={oppen === nyckel} onClick={() => setOppen(oppen === nyckel ? null : nyckel)}>
              <span className="radlank-text siffror">
                {g.namn}
                <small>
                  {g.serie.length > 1 ? g.serie.slice(-3).map((t) => tal(t.varde)).join(' → ') : formateraDatum(senaste.datum, 'kort')}
                </small>
              </span>
              {g.serie.length > 1 && <Minikurva varden={g.serie.slice(-6).map((t) => t.varde)} />}
              <span className="testvarde siffror">
                {tal(senaste.varde)}
                {g.enhet && <small> {g.enhet}</small>}
              </span>
            </button>
            {oppen === nyckel && (
              <ul className="lista dagar testhistorik">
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

/** Liten kurva över de senaste testresultaten. Bara form, inga axlar: talen står bredvid. */
function Minikurva({ varden }: { varden: readonly number[] }) {
  const B = 56
  const H = 24
  const min = Math.min(...varden)
  const max = Math.max(...varden)
  const spann = max - min || 1
  const punkter = varden.map((v, i) => [(i / Math.max(1, varden.length - 1)) * (B - 4) + 2, H - 3 - ((v - min) / spann) * (H - 6)] as const)
  const sista = punkter.at(-1)!
  return (
    <svg className="minikurva" viewBox={`0 0 ${B} ${H}`} width={B} height={H} aria-hidden="true">
      <polyline points={punkter.map(([x, y]) => `${x},${y}`).join(' ')} />
      <circle cx={sista[0]} cy={sista[1]} r={3} />
    </svg>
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
