import { describe, expect, it } from 'vitest'
import { useAdminAuditLogs } from '@/hooks/admin/useAdminAuditLogs'
import { captureRequestParams } from '@/test/requests'

const requestFor = (entry: string) => captureRequestParams('/api/admin/audit-logs', useAdminAuditLogs, entry)

describe('useAdminAuditLogs', () => {
  it('asks for the first page with 20 entries by default', async () => {
    expect(await requestFor('/')).toEqual({ page: '0', size: '20' })
  })

  it('sends the search text, the entity type and the action', async () => {
    expect(await requestFor('/?q=ana&entityType=PRODUCT&action=UPDATE')).toEqual({
      q: 'ana',
      entityType: 'PRODUCT',
      action: 'UPDATE',
      page: '0',
      size: '20'
    })
  })

  it('turns the page into a zero-based index and keeps the size', async () => {
    expect(await requestFor('/?page=2&size=50')).toEqual({ page: '1', size: '50' })
  })
})
