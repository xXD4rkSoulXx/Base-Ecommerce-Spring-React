import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardSection } from '@/components/section/admin/AdminDashboardSection'

describe('AdminDashboardSection', () => {
  it('shows the title and the content', () => {
    render(
      <AdminDashboardSection title="Recent orders" isError={false}>
        <p>content</p>
      </AdminDashboardSection>
    )

    expect(screen.getByText('Recent orders')).toBeInTheDocument()
    expect(screen.getByText('content')).toBeInTheDocument()
  })

  it('shows the error and hides the content when it failed', () => {
    render(
      <AdminDashboardSection title="Recent orders" isError>
        <p>content</p>
      </AdminDashboardSection>
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load this block')
    expect(screen.queryByText('content')).not.toBeInTheDocument()
  })

  it('shows the empty message and hides the content when it is empty', () => {
    render(
      <AdminDashboardSection title="Recent orders" isError={false} isEmpty emptyMessage="No orders yet">
        <p>content</p>
      </AdminDashboardSection>
    )

    expect(screen.getByText('No orders yet')).toBeInTheDocument()
    expect(screen.queryByText('content')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the error rather than the empty message when both apply', () => {
    render(
      <AdminDashboardSection title="Recent orders" isError isEmpty emptyMessage="No orders yet">
        <p>content</p>
      </AdminDashboardSection>
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText('No orders yet')).not.toBeInTheDocument()
  })
})
