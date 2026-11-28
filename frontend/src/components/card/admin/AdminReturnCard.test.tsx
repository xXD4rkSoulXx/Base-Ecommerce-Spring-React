import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminReturnCard } from '@/components/card/admin/AdminReturnCard'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import type { AdminReturnResponse } from '@/types/admin/adminReturn'
import { formatDateTime } from '@/utils/format'

const buildReturn = (overrides: Partial<AdminReturnResponse> = {}): AdminReturnResponse => ({
  id: 3,
  orderId: 42,
  customerEmail: 'ana@mail.com',
  address: {
    recipientName: 'Ana Costa',
    addressLine1: 'Rua A 1',
    addressLine2: '2 Esq',
    city: 'Lisboa',
    postalCode: '1000-001',
    country: 'PT',
    phone: '+351900000000'
  },
  status: 'REQUESTED',
  reason: 'DOES_NOT_FIT',
  createdAt: '2026-03-10T12:00:00Z',
  items: [
    { ref: 'REF-1', productName: 'Rain Jacket', color: 'BLACK', size: 'M', quantity: 2, imagePath: '/img/a.webp' }
  ],
  ...overrides
})

interface Options {
  canEdit?: boolean
  disabled?: boolean
}

const renderCard = (orderReturn: AdminReturnResponse, { canEdit = true, disabled = false }: Options = {}) => {
  const handlers = { onApprove: vi.fn(), onReject: vi.fn(), onReceive: vi.fn(), onRefund: vi.fn() }

  const view = renderWithProviders(
    <AdminReturnCard orderReturn={orderReturn} canEdit={canEdit} disabled={disabled} {...handlers} />
  )

  return { ...handlers, ...view }
}

describe('AdminReturnCard', () => {
  it('shows the status, the order, the customer, the date and the address', () => {
    renderCard(buildReturn())

    expect(screen.getByText('Requested')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Order #42' })).toHaveAttribute('href', '/admin/orders/42')
    expect(screen.getByText('ana@mail.com')).toBeInTheDocument()
    expect(screen.getByText(formatDateTime('2026-03-10T12:00:00Z'))).toBeInTheDocument()
    expect(
      screen.getByText('Ana Costa · Rua A 1, 2 Esq · 1000-001 Lisboa · Portugal · +351900000000')
    ).toBeInTheDocument()
  })

  it('leaves out the parts of the address that are missing', () => {
    renderCard(
      buildReturn({
        address: {
          recipientName: 'Ana Costa',
          addressLine1: 'Rua A 1',
          city: 'Lisboa',
          postalCode: '1000-001',
          country: 'PT',
          phone: ''
        }
      })
    )

    expect(screen.getByText('Ana Costa · Rua A 1 · 1000-001 Lisboa · Portugal')).toBeInTheDocument()
  })

  it('shows the reason and the comment', () => {
    renderCard(buildReturn({ reason: 'DEFECTIVE', comment: 'Broken zip' }))

    expect(screen.getByText('Defective or damaged · Broken zip')).toBeInTheDocument()
  })

  it('shows only the reason when there is no comment', () => {
    renderCard(buildReturn())

    expect(screen.getByText('Does not fit')).toBeInTheDocument()
  })

  it('lists the items with the image and the quantity', () => {
    const { container } = renderCard(buildReturn())

    expect(screen.getByText('Rain Jacket · M · BLACK')).toBeInTheDocument()
    expect(screen.getByText('× 2')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('src', '/img/a.webp')
  })

  it('shows an item without image', () => {
    const { container } = renderCard(
      buildReturn({
        items: [{ ref: 'REF-1', productName: 'Rain Jacket', color: 'BLACK', size: 'M', quantity: 1 }]
      })
    )

    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(screen.getByText('Rain Jacket · M · BLACK')).toBeInTheDocument()
  })

  describe('actions', () => {
    it('offers to approve or reject a requested return', async () => {
      const orderReturn = buildReturn()
      const { onApprove, onReject } = renderCard(orderReturn)

      await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
      await userEvent.click(screen.getByRole('button', { name: 'Reject' }))

      expect(onApprove).toHaveBeenCalledExactlyOnceWith(3)
      expect(onReject).toHaveBeenCalledExactlyOnceWith(orderReturn)
      expect(screen.queryByRole('button', { name: 'Mark as received' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Issue refund' })).not.toBeInTheDocument()
    })

    it('offers to mark an approved return as received', async () => {
      const { onReceive } = renderCard(buildReturn({ status: 'APPROVED' }))

      await userEvent.click(screen.getByRole('button', { name: 'Mark as received' }))

      expect(onReceive).toHaveBeenCalledExactlyOnceWith(3)
      expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Issue refund' })).not.toBeInTheDocument()
    })

    it('offers to refund a received return', async () => {
      const { onRefund } = renderCard(buildReturn({ status: 'RECEIVED' }))

      await userEvent.click(screen.getByRole('button', { name: 'Issue refund' }))

      expect(onRefund).toHaveBeenCalledExactlyOnceWith(3)
      expect(screen.queryByRole('button', { name: 'Mark as received' })).not.toBeInTheDocument()
    })

    it.each(['REJECTED', 'REFUNDED'] as const)('offers nothing for a %s return', (status) => {
      renderCard(buildReturn({ status }))

      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it.each(['REQUESTED', 'APPROVED', 'RECEIVED'] as const)(
      'offers nothing without permission to edit (%s)',
      (status) => {
        renderCard(buildReturn({ status }), { canEdit: false })

        expect(screen.queryByRole('button')).not.toBeInTheDocument()
      }
    )

    it('blocks the actions while disabled', () => {
      renderCard(buildReturn(), { disabled: true })

      expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled()
    })
  })

  describe('result', () => {
    it('shows the refunded amount when there is one', () => {
      renderCard(buildReturn({ status: 'RECEIVED', refundAmount: 50 }))

      expect(screen.getByText('Refunded')).toBeInTheDocument()
      expect(screen.getByText(priceText(50))).toBeInTheDocument()
    })

    it('shows a refund of zero', () => {
      renderCard(buildReturn({ status: 'RECEIVED', refundAmount: 0 }))

      expect(screen.getByText(priceText(0))).toBeInTheDocument()
    })

    it('shows no refund before there is an amount', () => {
      renderCard(buildReturn({ status: 'RECEIVED' }))

      expect(screen.queryByText('Refunded')).not.toBeInTheDocument()
    })

    it('shows the reason a return was rejected', () => {
      renderCard(buildReturn({ status: 'REJECTED', rejectionReason: 'Item was worn' }))

      expect(screen.getByText('Reason: Item was worn')).toBeInTheDocument()
    })

    it('shows no rejection reason when there is none', () => {
      renderCard(buildReturn())

      expect(screen.queryByText(/^Reason:/)).not.toBeInTheDocument()
    })
  })
})
