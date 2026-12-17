/**
 * Rutnätet på Idag (designrunda 4): Energi (rundmätare och protein), Steg i går, Nästa måltid och Pass i dag.
 * Rutnätet ersätter mätarna i Mat i dag och avsnittet Aktivitet, så att inget visas två gånger.
 * Saknat visas som –, aldrig 0. Rutorna värderar aldrig: samma datafärg över, under och inom målet.
 */
import { useCallback, useState } from 'react'
import { useFraga } from '../app/hooks'
import type { StadigDatabas } from '../db/databas'
import { aktivtHuvudprogram, maltext, naringsmal } from '../db/program'
import { markeraPass } from '../db/traning'
import type { Dagslogg, Pass } from '../db/typer'
import { Matare, Ruta, Rutatal, Rutnat } from '../komponenter/Byggstenar'
import { GlidandeTal } from '../komponenter/GlidandeTal'
import { IkonBock, IkonPlus } from '../komponenter/Ikoner'
import { Markor } from '../komponenter/Markor'
import { Rundmatare } from '../komponenter/Rundmatare'
import { laggTillDagar, type Datum } from '../lib/datum'
import { formateraHeltal, formateraKcal, formateraProtein } from '../lib/tal'
import { vibrera } from '../lib/vibration'
import { MALTIDSNAMN, nastaMaltid, type Plats } from '../plan/maltider'
import { atetSumma, dagsnaring, maltidsnaring, registreratUtanNaring, registreratUtanNaringText } from '../plan/naring'
import { misstanktGenomfort, passdetaljer, PASSTYP_TEXT, sorteraPass } from '../traning/pass'
import { stegsnitt } from '../traning/statistik'
import { stegmalVid } from '../traning/stegmal'
import { Passblad } from './traning/Passblad'
import { usePassutlaggning } from './traning/stod'
import { Maltidsblad } from './vecka/Maltidsblad'
import { maltidsnamn, useAngra, usePlanlage, useProfil } from './vecka/stod'

/** ”1 850–2 050 kcal/dag” blir ”1 850–2 050 kcal”: rutan gäller redan i dag. */
const utanPerDag = (text: string) => text.replace(/( protein)?\/dag$/, '')

type Bladlage = { sort: 'nytt' } | { sort: 'befintligt'; pass: Pass }

export function Idagrutor({ db, idag, loggar }: { db: StadigDatabas; idag: Datum; loggar: Dagslogg[] }) {
  usePassutlaggning(db, idag)
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const program = useFraga(useCallback(() => db.program.toArray(), [db]))
  const pass = useFraga(useCallback(() => db.pass.where('datum').equals(idag).toArray(), [db, idag]))
  const { kor, visa, kvitto } = useAngra(db)
  const [plats, setPlats] = useState<Plats | null>(null)
  const [blad, setBlad] = useState<Bladlage | null>(null)
  if (!lage || !program || !pass || profil === undefined) return null

  const aktivt = aktivtHuvudprogram(program, idag)
  const igar = laggTillDagar(idag, -1)

  /* Energi */
  const mal = naringsmal(aktivt, idag)
  const s = dagsnaring(lage, idag)
  const atet = atetSumma(s)
  const harAtet = atet.antal > 0
  const proteinKant = s.kant.antal + s.uppskattat.antal > s.kant.proteinOkant + s.uppskattat.proteinOkant
  const kcalText = harAtet ? `≈ ${formateraKcal(atet.kcal)}` : '–'
  const proteinText = harAtet && proteinKant ? `≈ ${formateraProtein(atet.protein)} g` : '–'
  const planKcal = atet.kcal + s.planerat.kcal
  // D3: en bekräftad måltid utan näring är registrerad, inte ”inget ätet”. Summan blir då en delsumma.
  const okand = registreratUtanNaringText(registreratUtanNaring(lage, idag))

  /* Steg */
  const igarLogg = loggar.find((l) => l.datum === igar) ?? null
  const steg = igarLogg?.steg ?? null
  const stegmal = stegmalVid(aktivt, idag)
  const snitt = stegsnitt(loggar, igar)

  /* Nästa måltid */
  const nasta = nastaMaltid(lage, idag)
  const nastaNaring = nasta ? maltidsnaring(nasta, lage) : null

  /* Pass */
  const dagens = sorteraPass(pass)

  return (
    <>
      <Rutnat className="sektion-nara idagrutor">
        <Ruta ikon="forbranning" etikett="Energi" className="ruta-energi">
          <Rundmatare
            fyll={harAtet ? atet.kcal : null}
            plan={planKcal > 0 ? planKcal : null}
            mal={mal.kcal ? [mal.kcal.min, mal.kcal.max] : null}
            etikett={`Energi: ${harAtet ? `ungefär ${formateraKcal(atet.kcal)} kcal ätet` : okand ? 'okänt' : 'inget ätet ännu'}${planKcal > 0 ? `, ungefär ${formateraKcal(planKcal)} kcal med det planerade` : ''}${mal.kcal ? `, mål ${maltext('kcal', mal.kcal)}` : ''}${okand ? `. ${okand}` : ''}`}
          >
            <span className={`rutatal-mitt${harAtet ? '' : ' rutatal-okant'}`}>
              <GlidandeTal text={kcalText} />
            </span>
            <span className="rundmatare-under">{harAtet ? 'kcal ätet' : okand ? 'okänt' : 'inget ätet'}</span>
          </Rundmatare>
          {okand && <p className="ruta-under ruta-centrerad">{okand}</p>}
          <p className="ruta-under ruta-centrerad">{mal.kcal ? `mål ${utanPerDag(maltext('kcal', mal.kcal)).replace(/ kcal$/, '')}` : 'inget mål'}</p>
          <div className="ruta-proteinrad">
            <span>Protein</span>
            <b className={`rutatal-mitt${proteinText === '–' ? ' rutatal-okant' : ''}`}>
              <GlidandeTal text={proteinText} />
            </b>
          </div>
          <Matare
            tunn
            fyll={harAtet && proteinKant ? atet.protein : null}
            plan={(proteinKant ? atet.protein : 0) + s.planerat.protein || null}
            mal={mal.protein ? [mal.protein.min, mal.protein.max] : null}
            etikett={`Protein: ${proteinText === '–' ? (harAtet || okand ? 'okänt' : 'inget ätet ännu') : `ungefär ${formateraProtein(atet.protein)} g ätet`}${mal.protein ? `, mål ${maltext('protein', mal.protein)}` : ''}`}
          />
          {mal.protein && <p className="ruta-under">mål {utanPerDag(maltext('protein', mal.protein))}</p>}
        </Ruta>

        <Ruta ikon="steg" etikett="Steg i går">
          <Rutatal varde={steg === null ? null : formateraHeltal(steg)}>
            {steg === null ? undefined : (
              <>
                {igarLogg?.stegStatus === 'uppskattat' && '≈ '}
                <GlidandeTal text={formateraHeltal(steg)} />
              </>
            )}
          </Rutatal>
          <p className="ruta-under">{steg === null ? 'saknas' : stegmal !== null ? `mål ${formateraHeltal(stegmal)}` : 'inget stegmål'}</p>
          {(steg !== null || stegmal !== null) && (
            <Matare
              fyll={steg}
              mal={stegmal}
              etikett={`Steg i går ${steg === null ? 'okänt' : formateraHeltal(steg)}${stegmal !== null ? `, mål ${formateraHeltal(stegmal)}` : ''}`}
            />
          )}
          <p className="ruta-under ruta-under-luft">Snitt 7 dagar</p>
          <p className={`ruta-namn siffror${snitt.medel === null ? ' rutatal-okant' : ''}`}>{snitt.medel === null ? '–' : formateraHeltal(Math.round(snitt.medel / 10) * 10)}</p>
        </Ruta>

        <Ruta ikon="mat" etikett="Nästa måltid" onClick={nasta ? () => setPlats({ datum: idag, typ: nasta.typ }) : undefined}>
          {nasta ? (
            <>
              <p className="ruta-namn">{MALTIDSNAMN[nasta.typ]}</p>
              <p className="ruta-text">{maltidsnamn(nasta, lage)}</p>
              <p className="ruta-under ruta-markorrad siffror">
                <Markor status={nasta.innehall.sort === 'okant' ? 'okand' : 'planerad'} />
                {nastaNaring?.kcal != null ? `≈ ${formateraKcal(nastaNaring.kcal)} kcal` : 'näring saknas'}
              </p>
            </>
          ) : (
            <>
              <p className="ruta-namn rutatal-okant">–</p>
              <p className="ruta-under">Inget mer planerat i dag</p>
            </>
          )}
        </Ruta>

        <Ruta
          ikon="pass"
          etikett="Pass i dag"
          hoger={
            <button type="button" className="ikonknapp ruta-plus" onClick={() => setBlad({ sort: 'nytt' })}>
              <IkonPlus etikett="Lägg till pass" />
            </button>
          }
        >
          {dagens.length === 0 ? (
            <>
              <p className="ruta-namn rutatal-okant">–</p>
              <p className="ruta-under">Inget pass i dag</p>
            </>
          ) : (
            <ul className="ruta-pass">
              {dagens.map((p) => (
                <li key={p.id}>
                  <button type="button" className="ruta-passknapp" onClick={() => setBlad({ sort: 'befintligt', pass: p })}>
                    <span className="ruta-namn">{p.namn}</span>
                    <span className="ruta-text siffror">
                      {p.status === 'ej_genomford' ? 'Blev inte av' : passdetaljer(p).join(' · ') || PASSTYP_TEXT[p.typ]}
                      {p.status === 'genomford' && ' · klart'}
                      {misstanktGenomfort(p) && <span className="varningstext"> · granska</span>}
                    </span>
                  </button>
                  {p.status === 'planerad' && (
                    <button
                      type="button"
                      className="knapp knapp-tonal knapp-liten"
                      onClick={() => {
                        vibrera()
                        void markeraPass(db, p.id, 'genomford').then((a) => visa('Passet är klart', a))
                      }}
                    >
                      <IkonBock /> Klar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Ruta>
      </Rutnat>
      {plats && <Maltidsblad db={db} lage={lage} profil={profil} idag={idag} plats={plats} kor={kor} onStang={() => setPlats(null)} />}
      {blad && (
        <Passblad
          db={db}
          lage={blad.sort === 'nytt' ? { sort: 'nytt', datum: idag, idag } : { ...blad, idag }}
          onStang={() => setBlad(null)}
          onSparad={(text, andringar) => {
            setBlad(null)
            visa(text, andringar)
          }}
        />
      )}
      {kvitto}
    </>
  )
}
