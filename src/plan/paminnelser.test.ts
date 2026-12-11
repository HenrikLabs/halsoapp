import { describe, expect, it } from 'vitest'
import type { Maltid } from '../db/typer'
import { paminnelsedelar } from './paminnelser'

describe('paminnelsedelar', () => {
  it('delar frysens påminnelse i rubrik och när', () => {
    const maltid = { typ: 'lunch' } as Maltid
    expect(paminnelsedelar({ sort: 'tina', nyckel: 'x', portionId: 'p', maltid, receptNamn: 'Testgryta', imorgon: true })).toEqual({
      titel: 'Ta fram testgryta ur frysen',
      sub: 'Till lunch i morgon',
    })
  })
  it('laga och kyl', () => {
    expect(paminnelsedelar({ sort: 'laga', nyckel: 'x', tillagningId: 't', receptNamn: 'Testgryta', portioner: 4, dagarSen: 1 })).toEqual({
      titel: 'Testgryta skulle lagas i går',
      sub: '4 portioner',
    })
    expect(paminnelsedelar({ sort: 'kyl', nyckel: 'x', tillagningId: 't', portionIds: ['a'], receptNamn: 'Testgryta', dagar: 3 })).toEqual({
      titel: 'Testgryta i kylen sedan 3 dagar',
      sub: '1 portion · ät eller frys',
    })
  })
})
