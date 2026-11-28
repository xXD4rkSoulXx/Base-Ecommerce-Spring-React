import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from '@/components/ui/EmptyState'
import { renderWithProviders } from '@/test/render'

describe('EmptyState', () => {
  it('shows the message and a link to the shop', () => {
    renderWithProviders(<EmptyState message="Your wishlist is empty" accent="cyan" />)

    expect(screen.getByText('Your wishlist is empty')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Enter Archive' })).toHaveAttribute('href', '/shop')
  })

  it('shows the icon when there is one', () => {
    renderWithProviders(<EmptyState message="Empty" accent="pink" icon={<span>heart</span>} />)

    expect(screen.getByText('heart')).toBeInTheDocument()
  })

  it('shows no icon box when there is none', () => {
    const { container } = renderWithProviders(<EmptyState message="Empty" accent="pink" />)

    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it('uses the pink accent on the button', () => {
    renderWithProviders(<EmptyState message="Empty" accent="pink" />)

    expect(screen.getByRole('link', { name: 'Enter Archive' })).toHaveClass('bg-neon-pink')
  })

  it('uses the cyan accent on the button', () => {
    renderWithProviders(<EmptyState message="Empty" accent="cyan" />)

    expect(screen.getByRole('link', { name: 'Enter Archive' })).toHaveClass('bg-neon-cyan')
  })
})
