/** #/nytt: vad som är nytt i varje version. */
import { gaTill } from '../app/navigering'
import { NYHETER } from '../app/nyheter'
import { IkonTillbaka } from '../komponenter/Ikoner'
import { formateraDatum } from '../lib/datum'

export function Nyheter() {
  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('installningar', 'om')}>
        <IkonTillbaka /> Om appen
      </button>
      <header className="sidhuvud">
        <h1>Vad är nytt</h1>
      </header>
      {NYHETER.map((n) => (
        <section key={n.version} className="sektion" aria-labelledby={`nytt-${n.version}`}>
          <h2 id={`nytt-${n.version}`} className="sektionsrubrik">
            Version {n.version} · {formateraDatum(n.datum, 'medAr')}
          </h2>
          <ul className="punktlista">
            {n.punkter.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
