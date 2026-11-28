import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardActivitySection } from '@/components/section/admin/AdminDashboardActivitySection'
import type { AdminAuditLogResponse } from '@/types/admin/adminAuditLog'
import { formatCompactDateTime } from '@/utils/format'

const activity: AdminAuditLogResponse[] = [
  {
    id: 1,
    actorEmail: 'admin@velo.test',
    action: 'CREATED',
    entityType: 'DISCOUNT_CODE',
    entityId: 3,
    entityLabel: 'SAVE10',
    createdAt: '2026-03-05T10:30:00Z'
  },
  {
    id: 2,
    actorEmail: 'rui@velo.test',
    action: 'STOCK_ADJUSTED',
    entityType: 'VARIANT',
    entityId: 5,
    entityLabel: 'Rain Jacket M',
    createdAt: '2026-03-06T09:00:00Z'
  }
]

describe('AdminDashboardActivitySection', () => {
  it('describes each entry as an action on an item, with the author and the date', () => {
    render(<AdminDashboardActivitySection activity={activity} />)

    const [first, second] = screen.getAllByRole('listitem')

    expect(first).toHaveTextContent('Created discount code SAVE10')
    expect(first).toHaveTextContent(`admin@velo.test · ${formatCompactDateTime(activity[0].createdAt)}`)
    expect(second).toHaveTextContent('Stock adjusted variant Rain Jacket M')
    expect(second).toHaveTextContent('rui@velo.test')
  })
})
