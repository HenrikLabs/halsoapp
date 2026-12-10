/** Veckan som gått i korthet: målen, vikt, steg, mat och datakvalitet. Samma siffror som i rapporten. */
import { vantext } from '../../traning/vanor'
import { MALAGE_TEXT, maltext, type Malage } from '../../db/program'
import { formateraHeltal, formateraKcal, formateraProtein, formateraVikt } from '../../lib/tal'
import { forandringstext } from '../../lib/vikt'
import type { Veckorapport } from '../../rapport/veckodata'
import { alkoholtext, extratext } from '../../plan/extra'
import { taggperiodtext } from '../../plan/taggar'

function Lage({ lage }: { lage: Malage | null }) {
  if (!lage) return null
  return <span className={lage === 'inom' ? 'bock' : 'svag'}> · {MALAGE_TEXT[lage]} målet</span>
}

export function Veckosammanfattning({ rapport: r }: { rapport: Veckorapport }) {
  const j = r.jamforelse
  const k = r.kvalitet
  const m = k.maltider
  return (
    <>
      <section className="sektion" aria-labelledby="rubrik-veckamal">
        <h2 id="rubrik-veckamal" className="sektionsrubrik">
          Mål
        </h2>
        <div className="rad siffror">
          <span className="etikett">Energi</span>
          <span>{maltext('kcal', r.mal.kcal)}</span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Protein</span>
          <span>{maltext('protein', r.mal.protein)}</span>
        </div>
        {j.kompletta === 0 ? (
          <p className="brodtext svag">Ingen dag har komplett näring, så veckan kan inte jämföras med målen.</p>
        ) : (
          <p className="brodtext siffror">
            Snitt {formateraKcal(j.kcalSnitt)} kcal/dag
            <Lage lage={j.kcalLage} />
            {j.proteinSnitt !== null && (
              <>
                , {formateraProtein(j.proteinSnitt)} g protein
                <Lage lage={j.proteinLage} />
              </>
            )}
            <span className="svag">
              {' '}
              – räknat på {j.kompletta} av 7 dagar med komplett näring
            </span>
          </p>
        )}
        {!r.mal.kcal && !r.mal.protein && (
          <p className="brodtext svag">
            Ange mål i <a href="#/installningar/mal">Inställningar → Mål</a>.
          </p>
        )}
      </section>

      <section className="sektion" aria-labelledby="rubrik-veckavikt">
        <h2 id="rubrik-veckavikt" className="sektionsrubrik">
          Vikt och aktivitet
        </h2>
        <div className="rad siffror">
          <span className="etikett">Veckomedel</span>
          <span>{r.vikt.medel.medel !== null ? `${formateraVikt(r.vikt.medel.medel)} kg` : 'saknas'}</span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Trend</span>
          <span>
            {r.vikt.trend !== null ? `${formateraVikt(r.vikt.trend)} kg` : 'saknas'}
            {r.vikt.forandring !== null && <span className="svag"> ({forandringstext(r.vikt.forandring)})</span>}
          </span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Steg per dag</span>
          <span>{r.steg.medel !== null ? `≈ ${formateraHeltal(Math.round(r.steg.medel / 10) * 10)}` : 'saknas'}</span>
        </div>
        {r.traning.stegmal !== null && r.traning.aktivitet.stegmal && (
          <div className="rad siffror">
            <span className="etikett">Stegmålet nått</span>
            <span>
              {r.traning.aktivitet.stegmal.nadda} av {r.traning.aktivitet.stegmal.kanda} dagar
            </span>
          </div>
        )}
        <div className="rad siffror">
          <span className="etikett">Genomförda pass</span>
          <span>
            {r.traning.aktivitet.genomforda}
            {r.traning.aktivitet.minuter > 0 && <span className="svag"> ({r.traning.aktivitet.minuter} min)</span>}
          </span>
        </div>
        {r.traning.vanor.map((v) => (
          <div key={v.namn} className="rad siffror">
            <span className="etikett">{v.namn}</span>
            <span>{vantext(v)}</span>
          </div>
        ))}
      </section>

      <section className="sektion" aria-labelledby="rubrik-veckamat">
        <h2 id="rubrik-veckamat" className="sektionsrubrik">
          Mat
        </h2>
        <div className="rad siffror">
          <span className="etikett">Registrerade måltider</span>
          <span>{m.registrerade}</span>
        </div>
        {m.saknas > 0 && (
          <div className="rad siffror">
            <span className="etikett">Utan näring</span>
            <span className="varningstext">{m.saknas}</span>
          </div>
        )}
        {m.obekraftade > 0 && (
          <div className="rad siffror">
            <span className="etikett">Planerade, inte bekräftade</span>
            <span className="varningstext">{m.obekraftade}</span>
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
        {r.avvikelser.length > 0 && (
          <div className="rad siffror">
            <span className="etikett">Avvikelser och kommentarer</span>
            <span>{r.avvikelser.length}</span>
          </div>
        )}
      </section>

      <section className="sektion" aria-labelledby="rubrik-veckadata">
        <h2 id="rubrik-veckadata" className="sektionsrubrik">
          Datakvalitet
        </h2>
        <p className="brodtext siffror">
          Vikt {k.vikt} av {k.morgondagar} dagar · steg {k.steg} av {k.kvallsdagar} · komplett näring {j.kompletta + j.bortraknade} av 7
          {k.kvallsdagar < 7 && <span className="svag"> · söndagens steg m.m. registreras i morgon bitti</span>}
        </p>
        <p className="brodtext siffror">
          {k.dagar.komplett} {k.dagar.komplett === 1 ? 'komplett dag' : 'kompletta dagar'} · {k.dagar.delvis} delvis
          {k.dagar.bortraknad > 0 && ` · ${k.dagar.bortraknad} räknas bort`}
        </p>
        {r.markerade.length > 0 && <p className="brodtext svag">Markerat: {r.markerade.map((t) => taggperiodtext(t)).join(', ')}</p>}
      </section>
    </>
  )
}
