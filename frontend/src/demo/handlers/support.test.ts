import { describe, expect, it } from 'vitest'
import { matchesQuery, notFound, paginate, readBoolean, readId, readOnly } from '@/demo/handlers/support'

const url = (query = '') => new URL(`http://api.test/api/items${query}`)
const items = Array.from({ length: 25 }, (_, index) => index + 1)

describe('paginate', () => {
  it('paginate: returns the first page with the default size', () => {
    const page = paginate(items, url())

    expect(page.content).toEqual(items.slice(0, 10))
    expect(page).toMatchObject({ page: 0, size: 10, totalElements: 25, totalPages: 3, first: true, last: false })
  })

  it('paginate: returns the requested page', () => {
    const page = paginate(items, url('?page=1&size=10'))

    expect(page.content).toEqual(items.slice(10, 20))
    expect(page).toMatchObject({ page: 1, first: false, last: false })
  })

  it('paginate: marks the last page', () => {
    const page = paginate(items, url('?page=2&size=10'))

    expect(page.content).toEqual([21, 22, 23, 24, 25])
    expect(page.last).toBe(true)
  })

  it('paginate: limits the size to 100', () => {
    expect(paginate(items, url('?size=500')).size).toBe(100)
  })

  it('paginate: limits the size to at least 1', () => {
    expect(paginate(items, url('?size=-5')).size).toBe(1)
  })

  it('paginate: falls back to the first page when the page is invalid', () => {
    expect(paginate(items, url('?page=abc')).page).toBe(0)
    expect(paginate(items, url('?page=-3')).page).toBe(0)
  })

  it('paginate: handles an empty list', () => {
    expect(paginate([], url())).toMatchObject({ content: [], totalElements: 0, totalPages: 0, first: true, last: true })
  })
})

describe('matchesQuery', () => {
  it('matchesQuery: matches everything when there is no query', () => {
    expect(matchesQuery(null, 'anything')).toBe(true)
    expect(matchesQuery('   ', 'anything')).toBe(true)
  })

  it('matchesQuery: ignores case and surrounding spaces', () => {
    expect(matchesQuery('  RAIN ', 'Rain Jacket')).toBe(true)
  })

  it('matchesQuery: matches any of the fields', () => {
    expect(matchesQuery('ana', 'REF-1', 'ana@mail.com')).toBe(true)
  })

  it('matchesQuery: matches numbers as text', () => {
    expect(matchesQuery('42', 42)).toBe(true)
  })

  it('matchesQuery: skips missing fields', () => {
    expect(matchesQuery('x', undefined, null, 'xylophone')).toBe(true)
    expect(matchesQuery('x', undefined, null)).toBe(false)
  })

  it('matchesQuery: does not match when no field contains the query', () => {
    expect(matchesQuery('zzz', 'Rain Jacket', 'REF-1')).toBe(false)
  })
})

describe('readId', () => {
  it('readId: reads a number from a string', () => {
    expect(readId('42')).toBe(42)
  })

  it('readId: reads the first value of a list', () => {
    expect(readId(['7', '8'])).toBe(7)
  })

  it('readId: is not a number when there is no value', () => {
    expect(readId(undefined)).toBeNaN()
  })
})

describe('readBoolean', () => {
  it('readBoolean: is undefined when the parameter is missing or empty', () => {
    expect(readBoolean(url(), 'active')).toBeUndefined()
    expect(readBoolean(url('?active='), 'active')).toBeUndefined()
  })

  it('readBoolean: reads true and false', () => {
    expect(readBoolean(url('?active=true'), 'active')).toBe(true)
    expect(readBoolean(url('?active=false'), 'active')).toBe(false)
  })

  it('readBoolean: treats any other value as false', () => {
    expect(readBoolean(url('?active=yes'), 'active')).toBe(false)
  })
})

describe('error responses', () => {
  it('notFound: answers 404 with a message', async () => {
    const response = notFound()

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ message: 'Not found' })
  })

  it('readOnly: answers 403 saying the demo is read-only', async () => {
    const response = readOnly()

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ message: 'This is a read-only demo. Changes are disabled.' })
  })
})
