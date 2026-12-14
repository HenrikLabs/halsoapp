/**
 * Göm bottenmenyn (och flytande knappar) medan skärmtangentbordet är öppet, och låt bottenark följa den synliga ytan. Med
 * interactive-widget=resizes-content krymper sidan när tangentbordet öppnas, och då skulle menyn annars
 * lägga sig ovanför tangentbordet. Sätter data-tangentbord="oppet" på <html>. Regeln står i src/lib/tangentbord.ts.
 */
import { useEffect } from 'react'
import { oppnarTangentbord, tangentbordOppet } from '../lib/tangentbord'

export function useTangentbord(): void {
  useEffect(() => {
    const vv = window.visualViewport
    let bredd = window.innerWidth
    let baslinje = Math.max(window.innerHeight, vv?.height ?? 0)
    const rot = document.documentElement
    const kontrollera = () => {
      const hojd = vv?.height ?? window.innerHeight
      // Reserv där resizes-content inte stöds: bottenark följer den synliga ytan, så att Spara syns ovanför tangentbordet.
      rot.style.setProperty('--synlig-hojd', `${Math.round(hojd)}px`)
      rot.style.setProperty('--synlig-topp', `${Math.round(vv?.offsetTop ?? 0)}px`)
      if (window.innerWidth !== bredd) {
        // Ny bredd (vriden telefon): börja om.
        bredd = window.innerWidth
        baslinje = hojd
      }
      const fokus = oppnarTangentbord(document.activeElement as HTMLElement | null)
      if (!fokus) baslinje = Math.max(baslinje, hojd, window.innerHeight)
      const oppet = tangentbordOppet(baslinje, hojd, fokus)
      if (oppet) rot.dataset.tangentbord = 'oppet'
      else delete rot.dataset.tangentbord
    }
    kontrollera()
    // Fokus flyttas före storleksändringen, så kontrollera även en stund efter.
    const senare = () => window.setTimeout(kontrollera, 250)
    vv?.addEventListener('resize', kontrollera)
    vv?.addEventListener('scroll', kontrollera)
    window.addEventListener('resize', kontrollera)
    document.addEventListener('focusin', senare)
    document.addEventListener('focusout', senare)
    return () => {
      vv?.removeEventListener('resize', kontrollera)
      vv?.removeEventListener('scroll', kontrollera)
      window.removeEventListener('resize', kontrollera)
      document.removeEventListener('focusin', senare)
      document.removeEventListener('focusout', senare)
      delete rot.dataset.tangentbord
    }
  }, [])
}
