import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardTodoCard } from '@/components/card/admin/AdminDashboardTodoCard'
import { renderWithProviders } from '@/test/render'

describe('AdminDashboardTodoCard', () => {
  it('shows the label and the count and links to the page', () => {
    renderWithProviders(<AdminDashboardTodoCard label="Orders to ship" count={4} to="/admin/orders" isError={false} />)

    expect(screen.getByText('Orders to ship')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/admin/orders')
  })

  it('highlights the count when there is something to do', () => {
    renderWithProviders(<AdminDashboardTodoCard label="Orders to ship" count={4} to="/admin/orders" isError={false} />)

    expect(screen.getByText('4')).toHaveClass('text-neon-pink')
  })

  it('does not highlight a zero count', () => {
    renderWithProviders(<AdminDashboardTodoCard label="Orders to ship" count={0} to="/admin/orders" isError={false} />)

    expect(screen.getByText('0')).not.toHaveClass('text-neon-pink')
  })

  it('shows an ellipsis while the count is loading', () => {
    renderWithProviders(
      <AdminDashboardTodoCard label="Orders to ship" count={undefined} to="/admin/orders" isError={false} />
    )

    expect(screen.getByText('…')).toBeInTheDocument()
  })

  it('shows a dash when the count failed to load', () => {
    renderWithProviders(<AdminDashboardTodoCard label="Orders to ship" count={4} to="/admin/orders" isError />)

    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.queryByText('4')).not.toBeInTheDocument()
  })
})
