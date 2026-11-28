import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { usePollCartAfterCheckout } from '@/hooks/usePollCartAfterCheckout'
import { CheckoutSuccess } from '@/pages/CheckoutSuccess'
import { renderWithProviders } from '@/test/render'

vi.mock('@/hooks/usePollCartAfterCheckout', () => ({ usePollCartAfterCheckout: vi.fn() }))

describe('CheckoutSuccess', () => {
  it('confirms the order was received', () => {
    renderWithProviders(<CheckoutSuccess />)

    expect(screen.getByRole('heading', { level: 1, name: 'Order Received' })).toBeInTheDocument()
    expect(screen.getByText(/your cart will be cleared as soon as it is done/)).toBeInTheDocument()
  })

  it('lists what happens next, in order', () => {
    renderWithProviders(<CheckoutSuccess />)

    const steps = screen.getAllByRole('listitem')

    expect(steps).toHaveLength(3)
    expect(steps[0]).toHaveTextContent('01Payment confirmation')
    expect(steps[1]).toHaveTextContent('02Order preparation')
    expect(steps[2]).toHaveTextContent('03Shipping')
  })

  it('links to the orders and back to the shop', () => {
    renderWithProviders(<CheckoutSuccess />)

    expect(screen.getByRole('link', { name: 'View Orders' })).toHaveAttribute('href', '/account')
    expect(screen.getByRole('link', { name: 'Continue Shopping' })).toHaveAttribute('href', '/shop')
  })

  it('starts refreshing the cart', () => {
    renderWithProviders(<CheckoutSuccess />)

    expect(usePollCartAfterCheckout).toHaveBeenCalledOnce()
  })
})
