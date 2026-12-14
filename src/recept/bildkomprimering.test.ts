/**
 * Komprimeringen körs i telefonens webbläsare. Här ersätts canvas, createImageBitmap och FileReader
 * med enkla låtsasversioner, så att storlek, format och reserv till JPEG kan kontrolleras i Node.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { komprimeraBild, KVALITET } from './bildkomprimering'

interface Ritning {
  bredd: number
  hojd: number
  typ: string
  kvalitet: number
}

function lattsasWebblasare(stodjerWebp: boolean, bild = { width: 4000, height: 3000 }) {
  const ritningar: Ritning[] = []
  const stangd = vi.fn()
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ ...bild, close: stangd })))
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ drawImage: vi.fn(), imageSmoothingEnabled: false, imageSmoothingQuality: 'low' }),
        toBlob: (klar: (b: Blob | null) => void, typ: string, kvalitet: number) => {
          ritningar.push({ bredd: canvas.width, hojd: canvas.height, typ, kvalitet })
          const faktisk = typ === 'image/webp' && !stodjerWebp ? 'image/png' : typ
          klar(new Blob([new Uint8Array(canvas.width === 0 ? 0 : 3000)], { type: faktisk }))
        },
      }
      return canvas
    },
  })
  vi.stubGlobal(
    'FileReader',
    class {
      result: string | null = null
      error: Error | null = null
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      readAsDataURL(b: Blob) {
        void b.arrayBuffer().then((buf) => {
          this.result = `data:${b.type};base64,${Buffer.from(buf).toString('base64')}`
          this.onload?.()
        })
      }
    },
  )
  return { ritningar, stangd }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('komprimeraBild', () => {
  it('skalar ner till 720 px och 160 px och sparar WebP som data-URL', async () => {
    const { ritningar, stangd } = lattsasWebblasare(true)
    const b = await komprimeraBild(new Blob(['x'], { type: 'image/jpeg' }), 'testgratang.jpg')
    expect(ritningar.map((r) => [r.bredd, r.hojd, r.typ])).toEqual([
      [720, 540, 'image/webp'],
      [160, 120, 'image/webp'],
    ])
    expect(ritningar[0]?.kvalitet).toBe(KVALITET)
    expect(b).toMatchObject({ bredd: 720, hojd: 540, kallfil: 'testgratang.jpg', bytes: 3000, miniatyrBytes: 3000 })
    expect(b.bild.startsWith('data:image/webp;base64,')).toBe(true)
    expect(stangd).toHaveBeenCalled()
  })

  it('blir JPEG om webbläsaren inte kan skapa WebP', async () => {
    const { ritningar } = lattsasWebblasare(false)
    const b = await komprimeraBild(new Blob(['x'], { type: 'image/png' }), null)
    expect(ritningar.filter((r) => r.typ === 'image/jpeg').map((r) => r.kvalitet)).toEqual([0.7, 0.7])
    expect(b.bild.startsWith('data:image/jpeg;base64,')).toBe(true)
  })

  it('förstorar aldrig en liten bild', async () => {
    const { ritningar } = lattsasWebblasare(true, { width: 600, height: 400 })
    await komprimeraBild(new Blob(['x']), null)
    expect(ritningar[0]).toMatchObject({ bredd: 600, hojd: 400 })
  })

  it('ger ett begripligt fel när bilden inte kan läsas (t.ex. HEIC)', async () => {
    lattsasWebblasare(true)
    vi.stubGlobal('createImageBitmap', vi.fn(async () => Promise.reject(new Error('okänt format'))))
    await expect(komprimeraBild(new Blob(['x'], { type: 'image/heic' }), 'testgratang.heic')).rejects.toThrow('JPEG-, PNG- eller WebP-format')
  })
})
