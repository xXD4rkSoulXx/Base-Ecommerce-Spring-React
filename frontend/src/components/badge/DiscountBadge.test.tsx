import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DiscountBadge } from '@/components/badge/DiscountBadge'

describe('DiscountBadge', () => {
  it('shows the percentage with a minus sign', () => {
    render(<DiscountBadge percentage={20} />)

    expect(screen.getByText('-20%')).toBeInTheDocument()
  })

  it('shows a different percentage when it changes', () => {
    const { rerender } = render(<DiscountBadge percentage={20} />)

    rerender(<DiscountBadge percentage={35} />)

    expect(screen.getByText('-35%')).toBeInTheDocument()
  })
})
