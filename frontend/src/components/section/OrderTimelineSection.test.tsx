import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrderTimelineSection } from '@/components/section/OrderTimelineSection'
import type { OrderStatusEventResponse } from '@/types/order'
import { formatDateTime } from '@/utils/format'

const events: OrderStatusEventResponse[] = [
  { status: 'PAID', occurredAt: '2026-03-05T10:31:00Z' },
  { status: 'PROCESSING', occurredAt: '2026-03-05T14:00:00Z' },
  { status: 'SHIPPED', occurredAt: '2026-03-06T08:00:00Z' }
]

describe('OrderTimelineSection', () => {
  it('shows each event with its status and date, in order', () => {
    render(<OrderTimelineSection events={events} />)

    const items = screen.getAllByRole('listitem')

    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Paid')
    expect(items[0]).toHaveTextContent(formatDateTime('2026-03-05T10:31:00Z'))
    expect(items[1]).toHaveTextContent('Processing')
    expect(items[2]).toHaveTextContent('Shipped')
  })

  it('draws a line between events but not after the last one', () => {
    const { container } = render(<OrderTimelineSection events={events} />)

    expect(container.querySelectorAll('li > span.absolute')).toHaveLength(2)
  })

  it('draws no line for a single event', () => {
    const { container } = render(<OrderTimelineSection events={[events[0]]} />)

    expect(container.querySelectorAll('li > span.absolute')).toHaveLength(0)
  })
})
