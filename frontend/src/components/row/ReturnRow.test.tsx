import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ReturnRow } from '@/components/row/ReturnRow'
import { priceText } from '@/test/format'
import type { OrderItemResponse, OrderReturnResponse } from '@/types/order'
import { formatDateTime } from '@/utils/format'

const orderItems: OrderItemResponse[] = [
  {
    id: 11,
    ref: 'REF-11',
    productName: 'Rain Jacket',
    color: 'BLACK',
    size: 'M',
    quantity: 2,
    unitPrice: 50,
    lineTotal: 100,
    returnableQuantity: 2
  }
]

const orderReturn = (overrides: Partial<OrderReturnResponse> = {}): OrderReturnResponse => ({
  id: 3,
  status: 'REQUESTED',
  reason: 'DOES_NOT_FIT',
  createdAt: '2026-03-10T09:00:00Z',
  items: [{ orderItemId: 11, quantity: 1 }],
  ...overrides
})

const renderRow = (overrides: Partial<OrderReturnResponse> = {}, actions?: React.ReactNode) =>
  render(<ReturnRow orderReturn={orderReturn(overrides)} orderItems={orderItems} actions={actions} />)

describe('ReturnRow', () => {
  it('shows the status, the date and the reason', () => {
    renderRow()

    expect(screen.getByText('Requested')).toBeInTheDocument()
    expect(screen.getByText(formatDateTime('2026-03-10T09:00:00Z'))).toBeInTheDocument()
    expect(screen.getByText('Does not fit')).toBeInTheDocument()
  })

  it('adds the comment to the reason', () => {
    renderRow({ reason: 'DEFECTIVE', comment: 'Broken zip' })

    expect(screen.getByText('Defective or damaged · Broken zip')).toBeInTheDocument()
  })

  it('lists the returned items with the quantity', () => {
    renderRow()

    expect(screen.getByText('Rain Jacket · M · BLACK')).toBeInTheDocument()
    expect(screen.getByText('× 1')).toBeInTheDocument()
  })

  it('still shows the quantity when the item is no longer in the order', () => {
    renderRow({ items: [{ orderItemId: 99, quantity: 2 }] })

    expect(screen.getByText('× 2')).toBeInTheDocument()
    expect(screen.queryByText(/Rain Jacket/)).not.toBeInTheDocument()
  })

  it('tells the customer to send the items back when approved', () => {
    renderRow({ status: 'APPROVED' })

    expect(screen.getByText('Approved: send the items back.')).toBeInTheDocument()
  })

  it.each(['REQUESTED', 'REJECTED', 'RECEIVED', 'REFUNDED'] as const)('does not say that for a %s return', (status) => {
    renderRow({ status })

    expect(screen.queryByText('Approved: send the items back.')).not.toBeInTheDocument()
  })

  it('shows why a return was rejected', () => {
    renderRow({ status: 'REJECTED', rejectionReason: 'Item was worn' })

    expect(screen.getByText('Reason: Item was worn')).toBeInTheDocument()
  })

  it('shows no rejection reason when there is none', () => {
    renderRow()

    expect(screen.queryByText(/^Reason:/)).not.toBeInTheDocument()
  })

  it('shows the refund once there is an amount', () => {
    renderRow({ status: 'RECEIVED', refundAmount: 45 })

    expect(screen.getByText('Refunded')).toBeInTheDocument()
    expect(screen.getByText(priceText(45))).toBeInTheDocument()
  })

  it('shows a refund of zero', () => {
    renderRow({ status: 'RECEIVED', refundAmount: 0 })

    expect(screen.getByText(priceText(0))).toBeInTheDocument()
  })

  it('shows no refund before there is an amount', () => {
    renderRow({ status: 'RECEIVED' })

    expect(screen.queryByText('Refunded')).not.toBeInTheDocument()
  })

  it('shows the actions it receives', () => {
    renderRow({}, <button type="button">Print return slip</button>)

    expect(screen.getByRole('button', { name: 'Print return slip' })).toBeInTheDocument()
  })
})
