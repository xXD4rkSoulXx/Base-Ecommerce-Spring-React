import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Ticker } from '@/components/layout/Ticker'

describe('Ticker', () => {
  it('shows the shipping and payment messages', () => {
    render(<Ticker />)

    expect(screen.getAllByText('Secure payments by Stripe')).not.toHaveLength(0)
    expect(screen.getAllByText('Live carrier rates at checkout')).not.toHaveLength(0)
  })

  it('repeats the messages once so the loop looks continuous', () => {
    render(<Ticker />)

    expect(screen.getAllByText('Discount codes at checkout')).toHaveLength(2)
  })

  it('hides the repeated copy from screen readers so the messages are read only once', () => {
    render(<Ticker />)

    const [first, second] = screen.getAllByText('Discount codes at checkout')

    expect(first.closest('[aria-hidden="true"]')).toBeNull()
    expect(second.closest('[aria-hidden="true"]')).not.toBeNull()
  })
})
