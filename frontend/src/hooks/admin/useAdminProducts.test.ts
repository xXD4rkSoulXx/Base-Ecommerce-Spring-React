import { describe, expect, it } from 'vitest'
import { useAdminProducts } from '@/hooks/admin/useAdminProducts'
import { captureRequestParams } from '@/test/requests'

const requestFor = (entry: string) => captureRequestParams('/api/admin/products', useAdminProducts, entry)

describe('useAdminProducts', () => {
  it('asks for the first page without filters by default', async () => {
    expect(await requestFor('/')).toEqual({ lowStock: 'false', page: '0', size: '10' })
  })

  it('sends the search text, the category and the low stock flag', async () => {
    expect(await requestFor('/?q=jacket&category=JACKETS&lowStock=true')).toEqual({
      q: 'jacket',
      category: 'JACKETS',
      lowStock: 'true',
      page: '0',
      size: '10'
    })
  })

  it('turns the page into a zero-based index and keeps the size', async () => {
    expect(await requestFor('/?page=3&size=25')).toEqual({ lowStock: 'false', page: '2', size: '25' })
  })
})
