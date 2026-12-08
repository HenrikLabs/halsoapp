/** Flikar som fylls med innehåll i kommande versioner. */
import { Tomt } from '../komponenter/Tomt'

function Sida({ rubrik, children }: { rubrik: string; children: React.ReactNode }) {
  return (
    <main className="sida">
      <header className="sidhuvud">
        <h1>{rubrik}</h1>
      </header>
      {children}
    </main>
  )
}

export const Vecka = () => (
  <Sida rubrik="Vecka">
    <Tomt rubrik="Ingen plan än">Här planerar du veckans måltider och pass, och ser vad som finns i kyl och frys.</Tomt>
  </Sida>
)

export const Handla = () => (
  <Sida rubrik="Handla">
    <Tomt rubrik="Inköpslistan är tom">Listan skapas från det du planerar att laga, sorterad i butikens ordning.</Tomt>
  </Sida>
)

export const Recept = () => (
  <Sida rubrik="Recept">
    <Tomt rubrik="Inga recept än">Här samlas dina recept. Du kan skriva egna eller klistra in från din AI-coach.</Tomt>
  </Sida>
)

export const Utveckling = () => (
  <Sida rubrik="Utveckling">
    <Tomt rubrik="Inget att visa än">Här följer du vikttrend, aktivitet, vanor, mått och program över tid.</Tomt>
  </Sida>
)
