import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DetailLine } from '@/components/ui/DetailLine'

describe('DetailLine', () => {
  it('shows the label and the value', () => {
    render(<DetailLine label="Subtotal" value="€10.00" />)

    expect(screen.getByText('Subtotal')).toBeInTheDocument()
    expect(screen.getByText('€10.00')).toBeInTheDocument()
  })

  it('adds the class given to the value', () => {
    render(<DetailLine label="Discount" value="-€2.00" valueClassName="text-neon-pink" />)

    expect(screen.getByText('-€2.00')).toHaveClass('text-neon-pink')
    expect(screen.getByText('Discount')).not.toHaveClass('text-neon-pink')
  })
})
