/** Förändringar som tal: förut → nu med två staplar per rad. Används i Insikter och söndagsgenomgången. */
import { Ikonruta } from '../../komponenter/Byggstenar'
import type { Ikonnamn } from '../../komponenter/ikondata'
import type { Observation } from '../../insikter/observationer'

const OBS_IKON: Record<string, Ikonnamn> = {
  steg: 'steg',
  foljsamhet: 'mal',
  alkohol: 'alkohol',
  extra: 'extra',
  sovn: 'somn',
  energi: 'forbranning',
  hunger: 'mat',
  vagningar: 'vag',
  kompletta: 'klar',
  midja: 'matt',
  pass: 'pass',
}

export function Forandringslista({ observationer }: { observationer: readonly Observation[] }) {
  return (
    <>
      <ul className="lista kort jamforelser">
        {observationer.map((o) => {
          const j = o.jamforelse
          const max = Math.max(j.fore, j.nu, 1e-9)
          return (
            <li key={o.id} className="jamforelse" aria-label={o.text}>
              <Ikonruta namn={OBS_IKON[o.id] ?? 'jamfor'} />
              <div className="jamforelse-text" aria-hidden="true">
                {j.namn}
                <small>
                  {j.foreText} → <b>{j.nuText}</b> {j.enhet}
                </small>
              </div>
              <div className="jamforelse-staplar" aria-hidden="true">
                <i className="fk-fore" style={{ width: `${Math.max(4, (j.fore / max) * 100)}%` }} />
                <i className="fk-nu" style={{ width: `${Math.max(4, (j.nu / max) * 100)}%` }} />
              </div>
            </li>
          )
        })}
      </ul>
      <div className="forklaring" aria-hidden="true">
        <span>
          <i className="fk-fore" />
          14 dagar före
        </span>
        <span>
          <i className="fk-nu" />
          senaste 14 dagarna
        </span>
      </div>
      <p className="fotnot">Bara skillnader som är tydliga visas.</p>
    </>
  )
}
