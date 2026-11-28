import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CheckoutBlockedSection } from '@/components/section/CheckoutBlockedSection'
import { renderWithProviders } from '@/test/render'

describe('CheckoutBlockedSection', () => {
  it('shows the title and a link with the label and the destination', () => {
    renderWithProviders(<CheckoutBlockedSection title="Your cart is empty" actionLabel="Go to the shop" to="/shop" />)

    expect(screen.getByRole('heading', { level: 1, name: 'Your cart is empty' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the shop' })).toHaveAttribute('href', '/shop')
  })

  it('shows the description when there is one', () => {
    renderWithProviders(
      <CheckoutBlockedSection
        title="Sign in"
        description="You need an account to pay"
        actionLabel="Sign in"
        to="/login"
      />
    )

    expect(screen.getByText('You need an account to pay')).toBeInTheDocument()
  })

  it('shows no description when there is none', () => {
    const { container } = renderWithProviders(
      <CheckoutBlockedSection title="Sign in" actionLabel="Sign in" to="/login" />
    )

    expect(container.querySelector('p')).not.toBeInTheDocument()
  })
})
