import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardRecentOrdersSection } from '@/components/section/admin/AdminDashboardRecentOrdersSection'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import type { AdminDashboardRecentOrderResponse } from '@/types/admin/adminDashboard'
import { formatCompactDateTime } from '@/utils/format'

const orders: AdminDashboardRecentOrderResponse[] = [
  { id: 42, customerName: 'Ana Costa', status: 'PAID', totalAmount: 105.5, createdAt: '2026-03-05T10:30:00Z' },
  { id: 43, customerName: 'Rui Lopes', status: 'SHIPPED', totalAmount: 20, createdAt: '2026-03-06T09:00:00Z' }
]

describe('AdminDashboardRecentOrdersSection', () => {
  it('shows each order with the customer, the date, the total and the status', () => {
    renderWithProviders(<AdminDashboardRecentOrdersSection orders={orders} />)

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText(formatCompactDateTime(orders[0].createdAt))).toBeInTheDocument()
    expect(screen.getByText(priceText(105.5))).toBeInTheDocument()
    expect(screen.getByText('Paid')).toBeInTheDocument()
    expect(screen.getByText('Shipped')).toBeInTheDocument()
  })

  it('links each order number to its page', () => {
    renderWithProviders(<AdminDashboardRecentOrdersSection orders={orders} />)

    expect(screen.getByRole('link', { name: '#42' })).toHaveAttribute('href', '/admin/orders/42')
    expect(screen.getByRole('link', { name: '#43' })).toHaveAttribute('href', '/admin/orders/43')
  })
})
