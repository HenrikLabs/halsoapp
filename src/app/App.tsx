import { useEffect, useState } from 'react'
import { lasMeta, type StadigDatabas } from '../db/databas'
import { META_ONBOARDING_KLAR } from '../db/standard'
import { Idag } from '../vyer/Idag'
import { Installningar } from '../vyer/Installningar'
import { Onboarding } from '../vyer/Onboarding'
import { Handla } from '../vyer/Handla'
import { VeckaVy } from '../vyer/vecka/VeckaVy'
import { Import } from '../vyer/Import'
import { ReceptVy } from '../vyer/recept/ReceptVy'
import { Utveckling } from '../vyer/Utveckling'
import { Rapportsida } from '../vyer/rapport/Rapportsida'
import { Sondagsgenomgang } from '../vyer/sondag/Sondagsgenomgang'
import { Nyheter } from '../vyer/Nyheter'
import { Bottenmeny } from './Bottenmeny'
import { useDatabas } from './hooks'
import { useVy } from './navigering'
import { useTangentbord } from './tangentbord'
import { Uppdateringsbanner } from './Uppdateringsbanner'

export function App() {
  const laddning = useDatabas()
  return (
    <>
      {laddning.status === 'klar' && <Start db={laddning.db} />}
      {laddning.status === 'fel' && (
        <main className="sida">
          <h1>Appen kunde inte starta</h1>
          <p className="felmeddelande">Databasen gick inte att öppna: {laddning.fel}</p>
          <p className="brodtext">Stäng appen helt och öppna den igen. Hjälper inte det, kontakta den som byggt appen.</p>
        </main>
      )}
      <Uppdateringsbanner />
    </>
  )
}

function Start({ db }: { db: StadigDatabas }) {
  const [onboardingKlar, setOnboardingKlar] = useState<boolean | null>(null)

  useEffect(() => {
    void lasMeta<boolean>(db, META_ONBOARDING_KLAR).then((v) => setOnboardingKlar(v === true))
  }, [db])

  if (onboardingKlar === null) return null
  if (!onboardingKlar) return <Onboarding db={db} onKlar={() => setOnboardingKlar(true)} />
  return <Skal db={db} />
}

function Skal({ db }: { db: StadigDatabas }) {
  const vy = useVy()
  useTangentbord()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [vy])

  return (
    <div className="skal">
      {vy === 'idag' && <Idag db={db} />}
      {vy === 'vecka' && <VeckaVy db={db} />}
      {vy === 'handla' && <Handla db={db} />}
      {vy === 'recept' && <ReceptVy db={db} />}
      {vy === 'utveckling' && <Utveckling db={db} />}
      {vy === 'installningar' && <Installningar db={db} />}
      {vy === 'importera' && <Import db={db} />}
      {vy === 'rapport' && <Rapportsida db={db} />}
      {vy === 'sondag' && <Sondagsgenomgang db={db} />}
      {vy === 'nytt' && <Nyheter />}
      <Bottenmeny aktiv={vy} />
    </div>
  )
}
