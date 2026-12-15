/**
 * Veckan som gått (söndagsgenomgången steg 1, designrunda 2 avsnitt 3.8): trendvikten som huvudbudskap,
 * veckan i siffror, mat mot målen, vanor som punkter och ”Mer om veckan” ett tryck in. Samma siffror som i rapporten.
 */
import { useState } from 'react'
import { hashForVy } from '../../app/navigering'
import { MALAGE_TEXT, maltext, type Malintervall } from '../../db/program'
import { Blad } from '../../komponenter/Blad'
import { Avsnitt, Huvudbudskap, Lank, Matarblock, Nyckeltal, Radlank, Status, Statusrad, type Nyckeltalscell } from '../../komponenter/Byggstenar'
import { Viktgraf } from '../../komponenter/Viktgraf'
import { formateraHeltal, formateraKcal, formateraProtein, formateraVikt } from '../../lib/tal'
import { formateraDatum } from '../../lib/datum'
import { forandringstext } from '../../lib/vikt'
import type { Veckorapport } from '../../rapport/veckodata'
import { alkoholtext, extratext } from '../../plan/extra'
import { taggperiodtext } from '../../plan/taggar'
import { PLANJAMFORELSE_TEXT } from '../../insikter/insikter'
import { forbranningstext } from '../../insikter/texter'
import { Forandringslista } from '../insikter/Forandringar'
import type { Insiktslage } from '../insikter/stod'
import { Vanpunkter } from '../traning/Vanflik'
import { visaVecka } from '../vecka/Veckoplan'

type Bladval = 'underlag' | 'forandringar' | 'avvikelser'

const stor = (s: string) => s.replace(/^./, (c) => c.toUpperCase())
const malvarden = (m: Malintervall | null): [number | null, number | null] | null => (m ? [m.min, m.max] : null)

export function Veckosammanfattning({ rapport: r, lage }: { rapport: Veckorapport; lage?: Insiktslage }) {
  const [blad, setBlad] = useState<Bladval | null>(null)
  const j = r.jamforelse
  const k = r.kvalitet
  const a = r.traning.aktivitet
  const i = lage?.insikter
  const veckansVikter = i ? i.allaMatningar.filter((m) => m.datum >= r.mandag && m.datum <= r.sondag) : []
  const veckansTrend = i ? i.serieAlla.filter((p) => p.datum >= r.mandag && p.datum <= r.sondag) : []

  const siffror: Nyckeltalscell[] = [
    { varde: r.vikt.medel.medel !== null ? formateraVikt(r.vikt.medel.medel) : null, enhet: 'kg', etikett: `veckomedel, ${r.vikt.medel.antal} ${r.vikt.medel.antal === 1 ? 'vägning' : 'vägningar'}` },
    {
      varde: r.steg.medel !== null ? formateraHeltal(Math.round(r.steg.medel / 10) * 10) : null,
      etikett: `steg per dag${r.traning.stegmal !== null && a.stegmal ? `, målet nått ${a.stegmal.nadda} av ${a.stegmal.kanda} dagar` : ''}`,
    },
    { varde: String(a.genomforda), etikett: a.minuter > 0 ? `pass, ${a.minuter} minuter` : 'pass' },
    r.naring.alkohol.antal > 0
      ? { varde: String(r.naring.alkohol.antal), etikett: `${r.naring.alkohol.antal === 1 ? 'dryck' : 'drycker'}, ≈ ${formateraKcal(r.naring.alkohol.kcal)} kcal` }
      : { varde: `${j.kompletta + j.bortraknade}`, etikett: 'av 7 dagar med komplett näring' },
  ]

  const observationer = i?.observationer ?? []

  return (
    <>
      {r.vikt.trend !== null && r.vikt.medel.antal === 0 ? (
        // S5: utan vägningar i veckan visas ingen trend som stort tal och ingen jämförelse med planen.
        <Huvudbudskap etikett="Trendvikt söndag" ikon="vag" rubrik="Inga vägningar den här veckan">
          <p className="hb-dampad siffror">
            Senaste trendvikt {formateraVikt(r.vikt.trend)} kg{r.vikt.senasteVagning ? ` (${formateraDatum(r.vikt.senasteVagning, 'kort')})` : ''}
          </p>
        </Huvudbudskap>
      ) : r.vikt.trend !== null ? (
        <Huvudbudskap etikett="Trendvikt söndag" ikon="vag" tal={formateraVikt(r.vikt.trend)} enhet="kg">
          <Statusrad lodrat>
            {r.vikt.forandring !== null && (
              <Status ikon={r.vikt.forandring < 0 ? 'nedat' : 'uppat'} ton="data">
                {forandringstext(r.vikt.forandring)} på veckan
              </Status>
            )}
            {i?.takt.ok && i.planjamforelse && (
              <Status ikon={i.planjamforelse === 'i_linje' ? 'klar' : 'info'} ton={i.planjamforelse === 'i_linje' ? 'data' : 'normal'}>
                {stor(PLANJAMFORELSE_TEXT[i.planjamforelse])}
              </Status>
            )}
          </Statusrad>
          {veckansVikter.length > 1 && <Viktgraf matningar={veckansVikter} serie={veckansTrend} fran={r.mandag} till={r.sondag} kompakt />}
        </Huvudbudskap>
      ) : (
        <Huvudbudskap etikett="Trendvikt söndag" ikon="vag" rubrik="Ingen vikt den här veckan" />
      )}

      <Avsnitt id="veckasiffror" titel="Veckan i siffror">
        <Nyckeltal celler={siffror} rutnat />
      </Avsnitt>

      <Avsnitt id="veckamat" titel="Mat, snitt per dag" hoger={<Lank onClick={() => visaVecka(r.mandag)} ikon="pil">Måltider</Lank>}>
        <div className="kort kort-text">
          {j.kompletta === 0 ? (
            <p>Ingen dag har komplett näring, så veckan kan inte jämföras med målen.</p>
          ) : (
            <>
              <Matarblock
                vanster={
                  <>
                    Energi ≈ <b>{formateraKcal(j.kcalSnitt)}</b> kcal
                  </>
                }
                hoger={r.mal.kcal ? `mål ${maltext('kcal', r.mal.kcal)}` : undefined}
                fyll={j.kcalSnitt}
                mal={malvarden(r.mal.kcal)}
                etikett={`Energi ≈ ${formateraKcal(j.kcalSnitt)} kcal per dag${j.kcalLage ? `, ${MALAGE_TEXT[j.kcalLage]} målet` : ''}`}
              />
              {j.proteinSnitt !== null && (
                <Matarblock
                  vanster={
                    <>
                      Protein ≈ <b>{formateraProtein(j.proteinSnitt)}</b> g
                    </>
                  }
                  hoger={r.mal.protein ? `mål ${maltext('protein', r.mal.protein)}` : undefined}
                  fyll={j.proteinSnitt}
                  mal={malvarden(r.mal.protein)}
                  etikett={`Protein ≈ ${formateraProtein(j.proteinSnitt)} g per dag${j.proteinLage ? `, ${MALAGE_TEXT[j.proteinLage]} målet` : ''}`}
                />
              )}
              <p className="fotnot">Räknat på {j.kompletta} av 7 dagar med komplett näring.</p>
            </>
          )}
          {!r.mal.kcal && !r.mal.protein && (
            <p className="fotnot">
              Ange mål i <a href={hashForVy('installningar', 'mal')}>Inställningar → Mål</a>.
            </p>
          )}
        </div>
      </Avsnitt>

      {r.traning.vanor.length > 0 && (
        <Avsnitt id="veckavanor" titel="Vanor">
          <ul className="lista kort">
            {r.traning.vanor.map((v) => (
              <li key={v.namn} className="vanrad-kort">
                <span className="vanrad-namn">{v.namn}</span>
                <Vanpunkter punkter={v.punkter} />
                <span className="vanrad-antal siffror">{v.registrerade > 0 ? `${v.ja} av ${v.registrerade}` : '–'}</span>
              </li>
            ))}
          </ul>
          <div className="forklaring" aria-hidden="true">
            <span>
              <Vanpunkter punkter={['ja']} />
              ja
            </span>
            <span>
              <Vanpunkter punkter={['nej']} />
              nej
            </span>
            <span>
              <Vanpunkter punkter={['okant']} />
              inte registrerat
            </span>
            <span>mån → sön</span>
          </div>
        </Avsnitt>
      )}

      <MerOmVeckan rapport={r} observationer={observationer.length} namn={observationer.map((o) => o.jamforelse.namn)} onValj={setBlad} />

      {blad === 'underlag' && (
        <Blad rubrik="Underlag" onStang={() => setBlad(null)}>
          <div className="grupp">
            <div className="rad siffror">
              <span className="etikett">Vikt</span>
              <span>
                {k.vikt} av {k.morgondagar} dagar
              </span>
            </div>
            <div className="rad siffror">
              <span className="etikett">Steg</span>
              <span>
                {k.steg} av {k.kvallsdagar} dagar
              </span>
            </div>
            <div className="rad siffror">
              <span className="etikett">Komplett näring</span>
              <span>{j.kompletta + j.bortraknade} av 7 dagar</span>
            </div>
            <div className="rad siffror">
              <span className="etikett">Dagar</span>
              <span>
                {k.dagar.komplett} kompletta · {k.dagar.delvis} delvis
                {k.dagar.bortraknad > 0 && ` · ${k.dagar.bortraknad} räknas bort`}
              </span>
            </div>
            <div className="rad siffror">
              <span className="etikett">Registrerade måltider</span>
              <span>{k.maltider.registrerade}</span>
            </div>
            {k.maltider.saknas > 0 && (
              <div className="rad siffror">
                <span className="etikett">Utan näring</span>
                <span className="varningstext">{k.maltider.saknas}</span>
              </div>
            )}
            {k.maltider.obekraftade > 0 && (
              <div className="rad siffror">
                <span className="etikett">Planerade, inte bekräftade</span>
                <span className="varningstext">{k.maltider.obekraftade}</span>
              </div>
            )}
            {r.naring.extra.antal > 0 && (
              <div className="rad siffror">
                <span className="etikett">Extra</span>
                <span>{extratext(r.naring.extra)}</span>
              </div>
            )}
            {r.naring.alkohol.antal > 0 && (
              <div className="rad siffror">
                <span className="etikett">Alkohol</span>
                <span>{alkoholtext(r.naring.alkohol)}</span>
              </div>
            )}
            {r.traning.vanor.map((v) => (
              <div key={v.namn} className="rad siffror">
                <span className="etikett">{v.namn}</span>
                <span>{v.dagar === 0 ? 'Inga dagar ännu' : v.registrerade === 0 ? 'Inte registrerat' : `${v.ja} av ${v.registrerade} registrerade dagar`}</span>
              </div>
            ))}
          </div>
          {k.kvallsdagar < 7 && <p className="fotnot">Söndagens steg med mera registreras i morgon bitti.</p>}
          {r.markerade.length > 0 && <p className="fotnot">Markerat: {r.markerade.map((t) => taggperiodtext(t)).join(', ')}</p>}
          {i?.forbranning && <p className="fotnot">{forbranningstext(i.forbranning)}</p>}
        </Blad>
      )}
      {blad === 'forandringar' && (
        <Blad rubrik="Förändringar mot veckorna före" onStang={() => setBlad(null)}>
          <Forandringslista observationer={observationer} />
        </Blad>
      )}
      {blad === 'avvikelser' && (
        <Blad rubrik="Avvikelser och kommentarer" onStang={() => setBlad(null)}>
          <ul className="lista">
            {r.avvikelser.map((t, n) => (
              <li key={n} className="listrad">
                {t}
              </li>
            ))}
          </ul>
        </Blad>
      )}
    </>
  )
}

function MerOmVeckan({
  rapport: r,
  observationer,
  namn,
  onValj,
}: {
  rapport: Veckorapport
  observationer: number
  namn: string[]
  onValj: (b: Bladval) => void
}) {
  const k = r.kvalitet
  const j = r.jamforelse
  const kortnamn = namn.map((n, x) => (x === 0 ? n : n.toLowerCase()))
  return (
    <Avsnitt id="veckamer" titel="Mer om veckan">
      <ul className="lista kort radlista">
        <li>
          <Radlank
            ikon="underlag"
            titel="Underlag"
            sub={`Vikt ${k.vikt} av ${k.morgondagar} dagar · näring ${j.kompletta + j.bortraknade} av 7 · steg ${k.steg} av ${k.kvallsdagar}`}
            onClick={() => onValj('underlag')}
          />
        </li>
        {observationer > 0 && (
          <li>
            <Radlank ikon="jamfor" titel="Förändringar mot veckorna före" sub={kortnamn.join(', ')} onClick={() => onValj('forandringar')} />
          </li>
        )}
        {r.avvikelser.length > 0 && (
          <li>
            <Radlank ikon="tagg" titel="Avvikelser och kommentarer" sub={r.avvikelser[0]} varde={r.avvikelser.length} onClick={() => onValj('avvikelser')} />
          </li>
        )}
        <li>
          <Radlank ikon="utveckling" titel="Insikter" sub="Takt, förbränning och prognos" href={hashForVy('utveckling', 'insikter')} />
        </li>
      </ul>
    </Avsnitt>
  )
}
