import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrderStatusBadge } from '@/components/badge/OrderStatusBadge'
import { ORDER_STATUS_LABELS } from '@/constants'
import type { OrderStatus } from '@/types/order'

const STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]

describe('OrderStatusBadge', () => {
  it.each(STATUSES)('shows the label of the %s status', (status) => {
    render(<OrderStatusBadge status={status} />)

    expect(screen.getByText(ORDER_STATUS_LABELS[status])).toBeInTheDocument()
  })

  it('highlights in pink an order that needs attention', () => {
    render(<OrderStatusBadge status="PAID" />)

    expect(screen.getByText(ORDER_STATUS_LABELS.PAID)).toHaveClass('text-neon-pink')
  })

  it('highlights in cyan an order that is on its way', () => {
    render(<OrderStatusBadge status="SHIPPED" />)

    expect(screen.getByText(ORDER_STATUS_LABELS.SHIPPED)).toHaveClass('text-neon-cyan')
  })

  it('keeps a finished order discreet', () => {
    render(<OrderStatusBadge status="DELIVERED" />)

    expect(screen.getByText(ORDER_STATUS_LABELS.DELIVERED)).toHaveClass('text-muted-foreground')
  })
})
