import { describe, expect, it } from 'vitest'
import { useAdminCustomers } from '@/hooks/admin/useAdminCustomers'
import { captureRequestParams } from '@/test/requests'

const requestFor = (entry: string) => captureRequestParams('/api/admin/customers', useAdminCustomers, entry)

describe('useAdminCustomers', () => {
  it('asks for the first page by default', async () => {
    expect(await requestFor('/')).toEqual({ page: '0', size: '10' })
  })

  it('sends the search text and turns the page into a zero-based index', async () => {
    expect(await requestFor('/?q=ana&page=4')).toEqual({ q: 'ana', page: '3', size: '10' })
  })
})
