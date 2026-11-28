import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrderRowsSection } from '@/components/section/OrderRowsSection'

describe('OrderRowsSection', () => {
  it('shows the title with the count and the rows', () => {
    render(
      <OrderRowsSection icon={<span>icon</span>} title="Returns" count={2}>
        <p>first row</p>
        <p>second row</p>
      </OrderRowsSection>
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Returns (2)' })).toBeInTheDocument()
    expect(screen.getByText('icon')).toBeInTheDocument()
    expect(screen.getByText('first row')).toBeInTheDocument()
    expect(screen.getByText('second row')).toBeInTheDocument()
  })

  it('can use a smaller heading', () => {
    render(
      <OrderRowsSection icon={null} title="Returns" count={1} as="h3">
        <p>row</p>
      </OrderRowsSection>
    )

    expect(screen.getByRole('heading', { level: 3, name: 'Returns (1)' })).toBeInTheDocument()
  })
})
