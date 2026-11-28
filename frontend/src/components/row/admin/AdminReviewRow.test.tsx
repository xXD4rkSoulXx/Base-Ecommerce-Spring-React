import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminReviewRow } from '@/components/row/admin/AdminReviewRow'
import { renderWithProviders } from '@/test/render'
import type { AdminReviewResponse } from '@/types/admin/adminReview'
import { formatDate } from '@/utils/format'

const review: AdminReviewResponse = {
  id: 4,
  productId: 5,
  productName: 'Rain Jacket',
  productRef: 'JKT-01',
  customerName: 'Ana Costa',
  customerEmail: 'ana@velo.test',
  rating: 4,
  title: 'Great jacket',
  description: 'Warm and light',
  hidden: false,
  createdAt: '2026-03-01T10:00:00Z'
}

interface Options {
  canEdit?: boolean
  canViewProduct?: boolean
  isBusy?: boolean
}

const renderRow = (overrides: Partial<AdminReviewResponse> = {}, options: Options = {}) => {
  const { canEdit = true, canViewProduct = true, isBusy = false } = options
  const onToggle = vi.fn()
  const target = { ...review, ...overrides }

  renderWithProviders(
    <table>
      <tbody>
        <AdminReviewRow
          review={target}
          canEdit={canEdit}
          canViewProduct={canViewProduct}
          isBusy={isBusy}
          onToggle={onToggle}
        />
      </tbody>
    </table>
  )

  return { onToggle, target }
}

describe('AdminReviewRow', () => {
  it('shows the product, the customer, the review and the date', () => {
    renderRow()

    expect(screen.getByText('JKT-01')).toBeInTheDocument()
    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText('ana@velo.test')).toBeInTheDocument()
    expect(screen.getByText('4/5')).toBeInTheDocument()
    expect(screen.getByText('Great jacket')).toBeInTheDocument()
    expect(screen.getByText('Warm and light')).toBeInTheDocument()
    expect(screen.getByText(formatDate(review.createdAt))).toBeInTheDocument()
  })

  it('links to the product when the admin can view it', () => {
    renderRow()

    expect(screen.getByRole('link', { name: 'Rain Jacket' })).toHaveAttribute('href', '/admin/products/5')
  })

  it('shows only the product name when the admin cannot view it', () => {
    renderRow({}, { canViewProduct: false })

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('shows a visible review with the option to hide it', () => {
    renderRow()

    expect(screen.getByText('Visible')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hide' })).toBeInTheDocument()
  })

  it('shows a hidden review with the option to show it', () => {
    renderRow({ hidden: true })

    expect(screen.getByText('Hidden')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument()
  })

  it('toggles the review', async () => {
    const { onToggle, target } = renderRow()

    await userEvent.click(screen.getByRole('button', { name: 'Hide' }))

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(target)
  })

  it('blocks the button while busy', () => {
    renderRow({}, { isBusy: true })

    expect(screen.getByRole('button', { name: 'Hide' })).toBeDisabled()
  })

  it('has no button when the admin cannot edit', () => {
    renderRow({}, { canEdit: false })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
