import { describe, expect, it } from 'vitest'
import { migreraData, type Migrering } from './migreringar'

const tillTva: Migrering = {
  fran: 1,
  till: 2,
  beskrivning: 'Lägger till fältet extra',
  migrera: (data) => ({ ...data, post: (data.post ?? []).map((p) => ({ ...(p as object), extra: 1 })) }),
}
const tillTre: Migrering = {
  fran: 2,
  till: 3,
  beskrivning: 'Byter namn på tabellen',
  migrera: ({ post, ...ovrigt }) => ({ ...ovrigt, poster: post ?? [] }),
}

describe('migreraData', () => {
  it('kör migreringarna i ordning', () => {
    const resultat = migreraData({ post: [{ id: 'a' }] }, 1, 3, [tillTre, tillTva])
    expect(resultat).toEqual({ poster: [{ id: 'a', extra: 1 }] })
  })

  it('gör ingenting när versionen redan stämmer', () => {
    const data = { post: [{ id: 'a' }] }
    expect(migreraData(data, 2, 2, [])).toBe(data)
  })

  it('ändrar inte indata', () => {
    const data = { post: [{ id: 'a' }] }
    migreraData(data, 1, 2, [tillTva])
    expect(data).toEqual({ post: [{ id: 'a' }] })
  })

  it('kastar fel om ett steg saknas', () => {
    expect(() => migreraData({}, 1, 3, [tillTva])).toThrow('från version 2 till 3 saknas')
  })

  it('kastar fel bakåt', () => {
    expect(() => migreraData({}, 3, 1, [])).toThrow('bakåt')
  })
})
