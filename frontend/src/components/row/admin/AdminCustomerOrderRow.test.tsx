import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AdminCustomerOrderRow } from '@/components/row/admin/AdminCustomerOrderRow'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import type { OrderSummaryResponse } from '@/types/order'
import { formatDate } from '@/utils/format'

const initialState = useAuthStore.getInitialState()

const order: OrderSummaryResponse = {
  id: 42,
  status: 'SHIPPED',
  createdAt: '2026-03-05T10:30:00Z',
  totalAmount: 105.5,
  currency: 'EUR'
}

const renderRow = () =>
  renderWithProviders(
    <table>
      <tbody>
        <AdminCustomerOrderRow order={order} />
      </tbody>
    </table>
  )

describe('AdminCustomerOrderRow', () => {
  afterEach(() => {
    useAuthStore.setState(initialState, true)
  })

  it('shows the date, the status and the total', () => {
    renderRow()

    expect(screen.getByText(formatDate(order.createdAt))).toBeInTheDocument()
    expect(screen.getByText('Shipped')).toBeInTheDocument()
    expect(screen.getByText(priceText(105.5))).toBeInTheDocument()
  })

  it('links to the order when the admin can read orders', () => {
    useAuthStore.getState().setAuth(buildUser({ permissions: ['ORDERS_READ'] }), 'token')

    renderRow()

    expect(screen.getByRole('link', { name: '#42' })).toHaveAttribute('href', '/admin/orders/42')
  })

  it('shows only the number when the admin cannot read orders', () => {
    useAuthStore.getState().setAuth(buildUser({ permissions: [] }), 'token')

    renderRow()

    expect(screen.getByText('#42')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
