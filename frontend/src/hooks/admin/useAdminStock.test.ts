import { describe, expect, it } from 'vitest'
import { useAdminStock } from '@/hooks/admin/useAdminStock'
import { captureRequestParams } from '@/test/requests'

const requestFor = (entry: string) => captureRequestParams('/api/admin/stock', useAdminStock, entry)

describe('useAdminStock', () => {
  it('asks for the first page without filters by default', async () => {
    expect(await requestFor('/')).toEqual({ lowStock: 'false', page: '0', size: '10' })
  })

  it('sends the search text and the low stock flag', async () => {
    expect(await requestFor('/?q=REF-1&lowStock=true')).toEqual({
      q: 'REF-1',
      lowStock: 'true',
      page: '0',
      size: '10'
    })
  })

  it('turns the page into a zero-based index', async () => {
    expect(await requestFor('/?page=2')).toEqual({ lowStock: 'false', page: '1', size: '10' })
  })
})
