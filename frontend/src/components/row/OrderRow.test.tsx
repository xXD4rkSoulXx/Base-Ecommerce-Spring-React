import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { OrderRow } from '@/components/row/OrderRow'
import { priceText } from '@/test/format'
import type { OrderSummaryResponse } from '@/types/order'
import { formatDate } from '@/utils/format'

const order: OrderSummaryResponse = {
  id: 42,
  status: 'SHIPPED',
  createdAt: '2026-03-05T10:30:00Z',
  totalAmount: 105.5,
  currency: 'EUR'
}

describe('OrderRow', () => {
  it('shows the number, the date, the status and the total', () => {
    render(<OrderRow order={order} onSelect={vi.fn()} />)

    expect(screen.getByText('#42')).toBeInTheDocument()
    expect(screen.getByText(formatDate(order.createdAt))).toBeInTheDocument()
    expect(screen.getByText('Shipped')).toBeInTheDocument()
    expect(screen.getByText(priceText(105.5))).toBeInTheDocument()
  })

  it('reports which order was chosen', async () => {
    const onSelect = vi.fn()
    render(<OrderRow order={order} onSelect={onSelect} />)

    await userEvent.click(screen.getByRole('button', { name: /Detail/ }))

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(42)
  })
})
