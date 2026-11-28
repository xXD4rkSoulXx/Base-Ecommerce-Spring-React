import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminCustomerRow } from '@/components/row/admin/AdminCustomerRow'
import { renderWithProviders } from '@/test/render'
import type { AdminCustomerResponse } from '@/types/admin/adminCustomer'
import { formatDate } from '@/utils/format'

const customer: AdminCustomerResponse = {
  id: 8,
  email: 'ana@velo.test',
  firstName: 'Ana',
  lastName: 'Costa',
  createdAt: '2026-01-10T10:00:00Z',
  orders: 7,
  lastOrderAt: '2026-03-01T10:00:00Z'
}

const renderRow = (overrides: Partial<AdminCustomerResponse> = {}) =>
  renderWithProviders(
    <table>
      <tbody>
        <AdminCustomerRow customer={{ ...customer, ...overrides }} />
      </tbody>
    </table>
  )

describe('AdminCustomerRow', () => {
  it('shows the name, the email, the sign-up date and the number of orders', () => {
    renderRow()

    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText('ana@velo.test')).toBeInTheDocument()
    expect(screen.getByText(formatDate(customer.createdAt))).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
  })

  it('shows the date of the last order', () => {
    renderRow()

    expect(screen.getByText(formatDate('2026-03-01T10:00:00Z'))).toBeInTheDocument()
  })

  it('shows a dash when the customer never ordered', () => {
    renderRow({ orders: 0, lastOrderAt: undefined })

    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('links to the customer page', () => {
    renderRow()

    expect(screen.getByRole('link', { name: /View/ })).toHaveAttribute('href', '/admin/customers/8')
  })
})
