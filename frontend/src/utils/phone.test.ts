import { describe, expect, it } from 'vitest'
import { getDialCode, onlyDigits, toInternationalPhone } from '@/utils/phone'

describe('getDialCode', () => {
  it.each([
    ['PT', '351'],
    ['US', '1'],
    ['GB', '44'],
    ['DE', '49']
  ])('getDialCode: returns the calling code of %s', (country, code) => {
    expect(getDialCode(country)).toBe(code)
  })
})

describe('toInternationalPhone', () => {
  it('toInternationalPhone: joins the plus sign, the calling code and the digits', () => {
    expect(toInternationalPhone('PT', '912345678')).toBe('+351912345678')
  })

  it('toInternationalPhone: uses the calling code of the given country', () => {
    expect(toInternationalPhone('US', '2025550123')).toBe('+12025550123')
  })
})

describe('onlyDigits', () => {
  it('onlyDigits: keeps only the digits', () => {
    expect(onlyDigits('+351 912-345 (678)')).toBe('351912345678')
  })

  it('onlyDigits: leaves a string of digits as it is', () => {
    expect(onlyDigits('912345678')).toBe('912345678')
  })

  it('onlyDigits: returns an empty string when there are no digits', () => {
    expect(onlyDigits('abc -')).toBe('')
  })

  it('onlyDigits: returns an empty string for an empty string', () => {
    expect(onlyDigits('')).toBe('')
  })
})
