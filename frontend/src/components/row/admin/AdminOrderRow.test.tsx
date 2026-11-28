import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminOrderRow } from '@/components/row/admin/AdminOrderRow'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import type { AdminOrderSummaryResponse } from '@/types/admin/adminOrder'
import { formatDateTime } from '@/utils/format'

const order: AdminOrderSummaryResponse = {
  id: 42,
  status: 'PAID',
  createdAt: '2026-03-05T10:30:00Z',
  totalAmount: 105.5,
  currency: 'EUR',
  customerEmail: 'ana@velo.test',
  recipientName: 'Ana Costa'
}

describe('AdminOrderRow', () => {
  it('shows the number, the recipient, the email, the date, the status and the total', () => {
    renderWithProviders(
      <table>
        <tbody>
          <AdminOrderRow order={order} />
        </tbody>
      </table>
    )

    expect(screen.getByText('#42')).toBeInTheDocument()
    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText('ana@velo.test')).toBeInTheDocument()
    expect(screen.getByText(formatDateTime(order.createdAt))).toBeInTheDocument()
    expect(screen.getByText('Paid')).toBeInTheDocument()
    expect(screen.getByText(priceText(105.5))).toBeInTheDocument()
  })

  it('links to the order page', () => {
    renderWithProviders(
      <table>
        <tbody>
          <AdminOrderRow order={order} />
        </tbody>
      </table>
    )

    expect(screen.getByRole('link', { name: /Detail/ })).toHaveAttribute('href', '/admin/orders/42')
  })
})
