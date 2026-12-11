/**
 * Byggstenarna från designrunda 2 (docs/DESIGNPRINCIPER.md avsnitt 10): huvudbudskap, status, nyckeltalsrad,
 * mätare, avsnitt, rad med pil, ikonruta, piller och förklaring. Samma sorts innehåll ska se likadant ut i alla vyer.
 */
import type { ReactNode } from 'react'
import { matarlage, type Matarvarden } from '../lib/matare'
import { Ikon, IkonPil } from './Ikoner'
import type { Ikonnamn } from './ikondata'

/* ---------- Huvudbudskap ---------- */

/** Huvudbudskap överst i vyn. Stort tal bara när det finns ett verkligt nyckeltal (annars rubrik). */
export function Huvudbudskap({
  etikett,
  href,
  tal,
  enhet,
  rubrik,
  children,
  etikettHoger,
  className = '',
  ariaLabel,
}: {
  etikett: string
  /** Gör etiketten till en länk med pil. */
  href?: string
  tal?: string
  enhet?: string
  /** Används i stället för tal när inget nyckeltal finns ännu. */
  rubrik?: ReactNode
  children?: ReactNode
  etikettHoger?: ReactNode
  className?: string
  ariaLabel?: string
}) {
  return (
    <section className={`huvudbudskap ${className}`} aria-label={ariaLabel ?? etikett}>
      {href ? (
        <a className="hb-etikett" href={href}>
          <span>{etikett}</span>
          <IkonPil />
        </a>
      ) : (
        <div className="hb-etikett">
          <span>{etikett}</span>
          {etikettHoger}
        </div>
      )}
      {tal !== undefined && (
        <p className="stortal">
          {tal}
          {enhet && <span className="stortal-enhet">{enhet}</span>}
        </p>
      )}
      {rubrik && <p className="hb-rubrik">{rubrik}</p>}
      {children}
    </section>
  )
}

/* ---------- Status ---------- */

export type Statuston = 'normal' | 'data' | 'svag' | 'accent'

/** Status: text med liten ikon, utan ram. Pillerform är reserverad för det som går att trycka på. */
export function Status({ ikon, ton = 'normal', children }: { ikon?: Ikonnamn; ton?: Statuston; children: ReactNode }) {
  return (
    <span className={`status${ton === 'normal' ? '' : ` status-${ton}`}`}>
      {ikon && <Ikon namn={ikon} />}
      {children}
    </span>
  )
}

export function Statusrad({ lodrat = false, children }: { lodrat?: boolean; children: ReactNode }) {
  return <div className={`statusrad${lodrat ? ' statusrad-lodrat' : ''}`}>{children}</div>
}

/* ---------- Nyckeltalsrad ---------- */

export type Nyckeltalscell = {
  /** Talet som text, eller null för okänt (visas som –). */
  varde: string | null
  enhet?: string
  etikett: string
}

/** 2–4 tal i en rad med korta etiketter. Ingen löptext. */
export function Nyckeltal({
  celler,
  rutnat = false,
  centrerad = false,
  className = '',
}: {
  celler: Nyckeltalscell[]
  rutnat?: boolean
  centrerad?: boolean
  className?: string
}) {
  return (
    <div className={`nyckeltal${rutnat ? ' nyckeltal-rutnat' : ''}${centrerad ? ' nyckeltal-centrerad' : ''} ${className}`}>
      {celler.map((c) => (
        <div key={c.etikett}>
          <div className={`nt-tal${c.varde === null ? ' nt-tal-okant' : ''}`}>
            {c.varde ?? '–'}
            {c.varde !== null && c.enhet && <small>{c.enhet}</small>}
          </div>
          <div className="nt-etikett">{c.etikett}</div>
        </div>
      ))}
    </div>
  )
}

/* ---------- Mätare ---------- */

/** Vågrät mätare: fylld del = känt, randig = planerat, ram (intervall) eller streck (ett värde) = mål. */
export function Matare({
  tunn = false,
  paBakgrund = false,
  etikett,
  ...varden
}: Matarvarden & { tunn?: boolean; paBakgrund?: boolean; etikett?: string }) {
  const l = matarlage(varden)
  return (
    <div
      className={`matare${tunn ? ' matare-tunn' : ''}${paBakgrund ? ' matare-pa-bakgrund' : ''}`}
      role={etikett ? 'img' : undefined}
      aria-label={etikett}
      aria-hidden={etikett ? undefined : true}
    >
      {l.plan > 0 && <i className="matare-plan" style={{ width: `${l.plan}%` }} />}
      {l.fyll > 0 && <i className="matare-fyll" style={{ width: `${l.fyll}%` }} />}
      {l.mal?.sort === 'intervall' && <span className="matare-mal" style={{ left: `${l.mal.fran}%`, width: `${l.mal.till - l.mal.fran}%` }} />}
      {l.mal?.sort === 'streck' && <span className="matare-streck" style={{ left: `${l.mal.vid}%` }} />}
    </div>
  )
}

/** Mätare med en rad text ovanför: värde till vänster, mål till höger. */
export function Matarblock({
  vanster,
  hoger,
  etikett,
  ...matare
}: Matarvarden & { vanster: ReactNode; hoger?: ReactNode; etikett?: string }) {
  return (
    <div className="matare-block">
      <div className="matare-text">
        <span>{vanster}</span>
        {hoger && <span className="svag">{hoger}</span>}
      </div>
      <Matare {...matare} etikett={etikett} />
    </div>
  )
}

/** Förklaring av mätarens delar. */
export function MatarForklaring({ plan = true, mal = true, fyll = 'ätet' }: { plan?: boolean; mal?: boolean; fyll?: string }) {
  return (
    <div className="forklaring" aria-hidden="true">
      <span>
        <i className="fk-fyll" />
        {fyll}
      </span>
      {plan && (
        <span>
          <i className="fk-plan" />
          planerat
        </span>
      )}
      {mal && (
        <span>
          <i className="fk-mal" />
          mål
        </span>
      )}
    </div>
  )
}

/* ---------- Avsnitt ---------- */

/** Avsnitt: rubrik (16 px, halvfet) med valfritt antal och högst en länk till höger. */
export function Avsnitt({
  id,
  titel,
  antal,
  hoger,
  under,
  children,
  className = '',
}: {
  id: string
  titel: string
  antal?: number | string | null
  hoger?: ReactNode
  under?: ReactNode
  children: ReactNode
  className?: string
}) {
  const rubrik = (
    <h2 id={`rubrik-${id}`} className="sektionsrubrik">
      {titel}
      {antal !== undefined && antal !== null && <span className="antal">{antal}</span>}
    </h2>
  )
  return (
    <section className={`sektion ${className}`} aria-labelledby={`rubrik-${id}`}>
      {hoger ? (
        <div className="avsnitt-huvud">
          {rubrik}
          {hoger}
        </div>
      ) : (
        rubrik
      )}
      {under && <p className="avsnitt-under">{under}</p>}
      {children}
    </section>
  )
}

/** Länk med 48 px träffyta, för avsnittshuvuden. */
export function Lank({ href, onClick, ikon, ikonForst = false, children }: { href?: string; onClick?: () => void; ikon?: Ikonnamn; ikonForst?: boolean; children: ReactNode }) {
  const innehall = (
    <>
      {ikon && ikonForst && <Ikon namn={ikon} />}
      {children}
      {ikon && !ikonForst && <Ikon namn={ikon} />}
    </>
  )
  return href ? (
    <a className="lank" href={href}>
      {innehall}
    </a>
  ) : (
    <button type="button" className="lank" onClick={onClick}>
      {innehall}
    </button>
  )
}

/* ---------- Ikonruta och rad med pil ---------- */

export function Ikonruta({ namn, handling = false }: { namn: Ikonnamn; handling?: boolean }) {
  return (
    <span className={`ikonruta${handling ? ' ikonruta-handling' : ''}`} aria-hidden="true">
      <Ikon namn={namn} />
    </span>
  )
}

/** Rad med pil: leder ett steg in. Knapp eller länk. */
export function Radlank({
  ikon,
  handling = false,
  titel,
  sub,
  varde,
  href,
  onClick,
  pil = 'hogre',
}: {
  ikon?: Ikonnamn
  handling?: boolean
  titel: ReactNode
  sub?: ReactNode
  varde?: ReactNode
  href?: string
  onClick?: () => void
  pil?: 'hogre' | 'ner' | 'upp' | 'ingen'
}) {
  const innehall = (
    <>
      {ikon && <Ikonruta namn={ikon} handling={handling} />}
      <span className="radlank-text">
        {titel}
        {sub && <small>{sub}</small>}
      </span>
      {varde !== undefined && varde !== null && <span className="radlank-varde">{varde}</span>}
      {pil === 'hogre' && <IkonPil />}
      {pil === 'ner' && <Ikon namn="nerat" />}
      {pil === 'upp' && <Ikon namn="uppat_pil" />}
    </>
  )
  return href ? (
    <a className="radlank" href={href}>
      {innehall}
    </a>
  ) : (
    <button type="button" className="radlank" onClick={onClick}>
      {innehall}
    </button>
  )
}

/* ---------- Piller ---------- */

/** Piller: bara för det som går att trycka på. */
export function Pill({ ikon, antal, href, onClick, children }: { ikon?: Ikonnamn; antal?: number | null; href?: string; onClick?: () => void; children: ReactNode }) {
  const innehall = (
    <>
      {ikon && <Ikon namn={ikon} />}
      {children}
      {antal !== undefined && antal !== null && <span className="antal">{antal}</span>}
    </>
  )
  return href ? (
    <a className="pill" href={href}>
      {innehall}
    </a>
  ) : (
    <button type="button" className="pill" onClick={onClick}>
      {innehall}
    </button>
  )
}
