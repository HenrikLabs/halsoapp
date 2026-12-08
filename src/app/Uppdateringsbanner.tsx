/**
 * ”Ny version finns”. Uppdaterar bara när användaren trycker – aldrig mitt i en registrering.
 */
import { useRegisterSW } from 'virtual:pwa-register/react'

const KONTROLLERA_VAR_TIMME = 60 * 60 * 1000

export function Uppdateringsbanner() {
  const {
    needRefresh: [nyVersion, setNyVersion],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registrering) {
      if (!registrering) return
      // Appen kan vara öppen länge. Leta efter nya versioner då och då och när den visas igen.
      window.setInterval(() => void registrering.update(), KONTROLLERA_VAR_TIMME)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registrering.update()
      })
    },
  })

  if (!nyVersion) return null
  return (
    <div className="banner" role="status">
      <span>Ny version finns</span>
      <span>
        <button type="button" className="knapp" onClick={() => setNyVersion(false)}>
          Senare
        </button>
        <button type="button" className="knapp" onClick={() => void updateServiceWorker(true)}>
          Uppdatera
        </button>
      </span>
    </div>
  )
}
