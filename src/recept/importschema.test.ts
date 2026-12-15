/**
 * docs/import-schema.json ska stämma med appen och med exemplen i dokumentationen, så att
 * AI-coachen kan lita på det. Testet läser filerna direkt.
 */
import { readFileSync } from 'node:fs'
import Ajv2020 from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import { VIKTINTERVALL } from '../lib/radformat'
import { extraheraInstruktion } from './aiInstruktion'
import { BILDFIL_MONSTER } from './bildfil'
import { ENHETER } from './enhet'
import { KANDA_INGREDIENSFALT, KANDA_RECEPTFALT, NARINGSSTATUSAR, tolkaImporttext, valideraRecept } from './import'
import { KATEGORIER } from './kategori'

const las = (fil: string) => readFileSync(new URL(`../../docs/${fil}`, import.meta.url), 'utf8')
const SCHEMA = JSON.parse(las('import-schema.json')) as {
  $defs: Record<string, { properties: Record<string, { enum?: unknown[]; pattern?: string }> }>
}
const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true })
const kontrollera = ajv.compile(SCHEMA)

/** Innehållet i alla ```json-block i en text. */
function jsonblock(text: string): string[] {
  return [...text.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1] ?? '')
}

const INSTRUKTION = extraheraInstruktion(las('AI-INSTRUKTION.md')) ?? ''

describe('import-schema.json', () => {
  it('är ett giltigt JSON Schema', () => {
    expect(ajv.validateSchema(SCHEMA)).toBe(true)
  })

  it('alla JSON-exempel i IMPORTFORMAT.md och AI-instruktionen följer schemat', () => {
    const block = [...jsonblock(las('IMPORTFORMAT.md')), ...jsonblock(INSTRUKTION)]
    expect(block.length).toBeGreaterThanOrEqual(7)
    for (const b of block) {
      const ok = kontrollera(JSON.parse(b))
      expect(ok, `${b.slice(0, 80)} … ${JSON.stringify(kontrollera.errors)}`).toBe(true)
    }
  })

  it('receptets och ingrediensens fält är desamma som appen läser', () => {
    expect(Object.keys(SCHEMA.$defs.recept?.properties ?? {}).sort()).toEqual([...KANDA_RECEPTFALT].sort())
    expect(Object.keys(SCHEMA.$defs.ingrediens?.properties ?? {}).sort()).toEqual([...KANDA_INGREDIENSFALT].sort())
  })

  it('listorna för kategori, näringsstatus och enhet och mönstret för bildfil är desamma som i appen', () => {
    const recept = SCHEMA.$defs.recept?.properties ?? {}
    expect(recept.kategori?.enum).toEqual([...KATEGORIER, null])
    expect(recept.naringsstatus?.enum).toEqual([...NARINGSSTATUSAR, null])
    expect(SCHEMA.$defs.enhet as unknown).toEqual({ enum: [...ENHETER, null] })
    expect(new RegExp(recept.bildfil?.pattern ?? '').source).toBe(BILDFIL_MONSTER.source.replace('(?:', '(').replace('(?:', '('))
  })

  it('vikten i dagsloggen har samma gräns som appen (30–300 kg)', () => {
    const vikt = (SCHEMA.$defs.dagslogg?.properties.vikt ?? {}) as { minimum?: number; maximum?: number }
    expect([vikt.minimum, vikt.maximum]).toEqual([VIKTINTERVALL.min, VIKTINTERVALL.max])
  })

  it('underkänner okända fält, tal som text och fel bildfil – appen är mer tolerant', () => {
    const recept = (extra: Record<string, unknown>) => ({
      format: 'halsoapp',
      version: 1,
      typ: 'recept',
      data: [{ namn: 'Testsoppa', portioner: 2, ingredienser: [{ namn: 'testmorot' }], instruktioner: ['Koka.'], ...extra }],
    })
    expect(kontrollera(recept({}))).toBe(true)
    expect(kontrollera(recept({ bildUrl: 'https://example.com/a.jpg' }))).toBe(false)
    expect(kontrollera(recept({ portioner: '2' }))).toBe(false)
    expect(kontrollera(recept({ bildfil: 'Testsoppa.JPG' }))).toBe(false)
    expect(kontrollera(recept({ kategori: 'dessert' }))).toBe(false)
    expect(kontrollera(recept({ naringsstatus: 'kontrollerat' }))).toBe(true)
    expect(kontrollera({ format: 'halsoapp', version: 2, typ: 'recept', data: [] })).toBe(false)
  })
})

describe('AI-instruktionen (fas 7d)', () => {
  it('beskriver alla nya fält, bildfilens standard och regeln för kontrollerat', () => {
    for (const falt of ['"kalla"', '"upphovsperson"', '"receptUrl"', '"naringskalla"', '"anpassning"', '"kategori"', '"bildfil"', '"bildkalla"', '"naringsstatus"']) {
      expect(INSTRUKTION, falt).toContain(falt)
    }
    expect(INSTRUKTION).toContain('bara a–z, 0–9 och bindestreck')
    expect(INSTRUKTION).toContain('Sätt aldrig kontrollerat på eget initiativ')
    for (const par of ['"nötfärs 5 %" och "nötfärs 14 %"', '"vispgrädde 40 %" och "matlagningsgrädde 15 %"', '"fullkornspasta" och "pasta"', '"fryst broccoli"', '"kycklingbröstfilé"']) {
      expect(INSTRUKTION, par).toContain(par)
    }
  })

  it('exemplet har fettet till formen, uppskattad näring utan källa och importeras utan varningar', () => {
    const [kuvert] = tolkaImporttext(jsonblock(INSTRUKTION)[0] ?? '').kuvert
    const v = valideraRecept(kuvert?.data[0], 1, '2027-01-10T19:30:00+01:00', () => 'x')
    expect(v.fel).toEqual([])
    expect(v.varningar).toEqual([])
    expect(v.okandaFalt).toEqual([])
    expect(v.recept).toMatchObject({ naringsstatus: 'uppskattat', naringskalla: null })
    expect(v.recept?.ingredienser.some((i) => i.anteckning === 'till formen' && i.basvara)).toBe(true)
  })
})
