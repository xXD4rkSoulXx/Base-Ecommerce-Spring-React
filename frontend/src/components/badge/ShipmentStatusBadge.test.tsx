import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ShipmentStatusBadge } from '@/components/badge/ShipmentStatusBadge'
import { SHIPMENT_STATUS_LABELS } from '@/constants'
import type { ShipmentStatus } from '@/types/order'

const STATUSES = Object.keys(SHIPMENT_STATUS_LABELS) as ShipmentStatus[]

describe('ShipmentStatusBadge', () => {
  it.each(STATUSES)('shows the label of the %s status', (status) => {
    render(<ShipmentStatusBadge status={status} />)

    expect(screen.getByText(SHIPMENT_STATUS_LABELS[status])).toBeInTheDocument()
  })

  it('highlights in cyan a parcel that is moving', () => {
    render(<ShipmentStatusBadge status="IN_TRANSIT" />)

    expect(screen.getByText(SHIPMENT_STATUS_LABELS.IN_TRANSIT)).toHaveClass('text-neon-cyan')
  })

  it('highlights in pink a delivery failure', () => {
    render(<ShipmentStatusBadge status="FAILURE" />)

    expect(screen.getByText(SHIPMENT_STATUS_LABELS.FAILURE)).toHaveClass('text-neon-pink')
  })

  it('keeps a delivered parcel discreet', () => {
    render(<ShipmentStatusBadge status="DELIVERED" />)

    expect(screen.getByText(SHIPMENT_STATUS_LABELS.DELIVERED)).toHaveClass('text-muted-foreground')
  })
})
