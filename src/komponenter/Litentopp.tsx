/**
 * Krympt toppfält: när sidans rubrik har rullats bort visas rubriken på en smal rad överst,
 * med samma handling som i rubriken. Vanligt Android-mönster.
 */
import { useEffect, useState, type ReactNode, type RefObject } from 'react'

export function Litentopp({
  mal,
  titel,
  under,
  children,
}: {
  mal: RefObject<HTMLElement | null>
  titel: string
  under?: string
  children?: ReactNode
}) {
  const [synlig, setSynlig] = useState(false)

  useEffect(() => {
    const element = mal.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observator = new IntersectionObserver(([post]) => setSynlig(post ? !post.isIntersecting : false))
    observator.observe(element)
    return () => observator.disconnect()
  }, [mal])

  return (
    <div className="litentopp" data-synlig={synlig} aria-hidden={!synlig} inert={!synlig}>
      <p className="litentopp-titel">
        {titel}
        {under && <span className="svag siffror"> · {under}</span>}
      </p>
      {children}
    </div>
  )
}
