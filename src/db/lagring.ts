/** Beständig lagring: ber webbläsaren att inte rensa appens data när utrymmet blir litet. */

export interface Lagringsstatus {
  /** null = webbläsaren kan inte svara. */
  bestandig: boolean | null
  anvant: number | null
  kvot: number | null
}

export async function begarBestandigLagring(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null
  try {
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return null
  }
}

export async function lasLagringsstatus(): Promise<Lagringsstatus> {
  const status: Lagringsstatus = { bestandig: null, anvant: null, kvot: null }
  try {
    if (navigator.storage?.persisted) status.bestandig = await navigator.storage.persisted()
    if (navigator.storage?.estimate) {
      const uppskattning = await navigator.storage.estimate()
      status.anvant = uppskattning.usage ?? null
      status.kvot = uppskattning.quota ?? null
    }
  } catch {
    // Okänt – visas som ”–”.
  }
  return status
}
