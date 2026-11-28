import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ReturnStatusBadge } from '@/components/badge/ReturnStatusBadge'
import { RETURN_STATUS_LABELS } from '@/constants'
import type { ReturnStatus } from '@/types/order'

const STATUSES = Object.keys(RETURN_STATUS_LABELS) as ReturnStatus[]

describe('ReturnStatusBadge', () => {
  it.each(STATUSES)('shows the label of the %s status', (status) => {
    render(<ReturnStatusBadge status={status} />)

    expect(screen.getByText(RETURN_STATUS_LABELS[status])).toBeInTheDocument()
  })

  it('highlights in pink a return waiting for a decision', () => {
    render(<ReturnStatusBadge status="REQUESTED" />)

    expect(screen.getByText(RETURN_STATUS_LABELS.REQUESTED)).toHaveClass('text-neon-pink')
  })

  it('highlights in cyan an approved return', () => {
    render(<ReturnStatusBadge status="APPROVED" />)

    expect(screen.getByText(RETURN_STATUS_LABELS.APPROVED)).toHaveClass('text-neon-cyan')
  })

  it('shows a rejected return as an error', () => {
    render(<ReturnStatusBadge status="REJECTED" />)

    expect(screen.getByText(RETURN_STATUS_LABELS.REJECTED)).toHaveClass('text-destructive')
  })
})
