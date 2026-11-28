import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminAuditLogRow } from '@/components/row/admin/AdminAuditLogRow'
import type { AdminAuditLogResponse } from '@/types/admin/adminAuditLog'
import { formatDateTime } from '@/utils/format'

const auditLog: AdminAuditLogResponse = {
  id: 1,
  actorEmail: 'admin@velo.test',
  action: 'UPDATED',
  entityType: 'PRODUCT',
  entityId: 5,
  entityLabel: 'Rain Jacket',
  details: 'Price changed',
  createdAt: '2026-03-05T10:30:00Z'
}

const renderRow = (overrides: Partial<AdminAuditLogResponse> = {}) =>
  render(
    <table>
      <tbody>
        <AdminAuditLogRow auditLog={{ ...auditLog, ...overrides }} />
      </tbody>
    </table>
  )

describe('AdminAuditLogRow', () => {
  it('shows the date, who did it, what was done and to what', () => {
    renderRow()

    expect(screen.getByText(formatDateTime(auditLog.createdAt))).toBeInTheDocument()
    expect(screen.getByText('admin@velo.test')).toBeInTheDocument()
    expect(screen.getByText('Updated')).toBeInTheDocument()
    expect(screen.getByText('Product')).toBeInTheDocument()
    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
  })

  it('shows the details', () => {
    renderRow()

    expect(screen.getByText('Price changed')).toBeInTheDocument()
  })

  it('shows a dash when there are no details', () => {
    renderRow({ details: undefined })

    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it.each(['ARCHIVED', 'DEACTIVATED', 'HIDDEN', 'IMAGE_DELETED', 'REJECTED', 'REFUNDED'] as const)(
    'highlights the destructive action %s in pink',
    (action) => {
      renderRow({ action })

      expect(screen.getByText(/./, { selector: 'span' })).toHaveClass('text-neon-pink')
    }
  )

  it.each(['CREATED', 'UPDATED', 'RESTORED', 'STOCK_SET', 'APPROVED'] as const)(
    'shows the action %s in cyan',
    (action) => {
      renderRow({ action })

      expect(screen.getByText(/./, { selector: 'span' })).toHaveClass('text-neon-cyan')
    }
  )
})
