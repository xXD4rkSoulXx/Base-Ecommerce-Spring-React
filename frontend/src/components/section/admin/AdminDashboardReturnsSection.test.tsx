import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardReturnsSection } from '@/components/section/admin/AdminDashboardReturnsSection'
import type { AdminDashboardReturnResponse } from '@/types/admin/adminDashboard'
import { formatCompactDateTime } from '@/utils/format'

const returns: AdminDashboardReturnResponse[] = [
  { id: 3, orderId: 7, customerName: 'Ana Costa', status: 'REQUESTED', createdAt: '2026-03-10T09:00:00Z' },
  { id: 4, orderId: 8, customerName: 'Rui Lopes', status: 'APPROVED', createdAt: '2026-03-11T09:00:00Z' }
]

describe('AdminDashboardReturnsSection', () => {
  it('shows each return with its order, the customer, the date and the status', () => {
    render(<AdminDashboardReturnsSection returns={returns} />)

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Return #3')).toBeInTheDocument()
    expect(screen.getByText('· order #7')).toBeInTheDocument()
    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText(formatCompactDateTime(returns[0].createdAt))).toBeInTheDocument()
    expect(screen.getByText('REQUESTED')).toBeInTheDocument()
    expect(screen.getByText('APPROVED')).toBeInTheDocument()
  })
})
