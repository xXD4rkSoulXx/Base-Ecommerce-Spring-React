import { describe, expect, it } from 'vitest'
import { createRandom, DAY, HOUR, roundMoney, toIso } from '@/demo/data/random'

const sequence = (seed: number, length = 5) => {
  const random = createRandom(seed)

  return Array.from({ length }, () => random.next())
}

describe('createRandom', () => {
  it('next: gives the same sequence for the same seed', () => {
    expect(sequence(42)).toEqual(sequence(42))
  })

  it('next: gives a different sequence for a different seed', () => {
    expect(sequence(42)).not.toEqual(sequence(43))
  })

  it('next: stays between 0 (included) and 1 (excluded)', () => {
    sequence(7, 1000).forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    })
  })

  it('int: stays within the limits and reaches both of them', () => {
    const random = createRandom(1)
    const values = Array.from({ length: 500 }, () => random.int(3, 6))

    expect(Math.min(...values)).toBe(3)
    expect(Math.max(...values)).toBe(6)
    values.forEach((value) => expect(Number.isInteger(value)).toBe(true))
  })

  it('pick: returns an item of the list', () => {
    const random = createRandom(1)
    const items = ['a', 'b', 'c']

    Array.from({ length: 50 }, () => random.pick(items)).forEach((item) => expect(items).toContain(item))
  })

  it('chance: never happens with probability 0 and always with probability 1', () => {
    const random = createRandom(1)

    expect(Array.from({ length: 100 }, () => random.chance(0)).some(Boolean)).toBe(false)
    expect(Array.from({ length: 100 }, () => random.chance(1)).every(Boolean)).toBe(true)
  })
})

describe('roundMoney', () => {
  it('roundMoney: rounds to two decimals', () => {
    expect(roundMoney(1.2345)).toBe(1.23)
    expect(roundMoney(1.239)).toBe(1.24)
  })

  it('roundMoney: keeps a value that already has two decimals', () => {
    expect(roundMoney(19.99)).toBe(19.99)
  })
})

describe('toIso', () => {
  it('toIso: writes the timestamp as an ISO date', () => {
    expect(toIso(0)).toBe('1970-01-01T00:00:00.000Z')
  })
})

describe('time constants', () => {
  it('DAY: is 24 hours', () => {
    expect(DAY).toBe(24 * HOUR)
  })
})
