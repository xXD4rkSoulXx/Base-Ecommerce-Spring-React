import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CheckoutReviewSection } from '@/components/section/CheckoutReviewSection'
import type { CheckoutAddressForm } from '@/schemas/checkout'
import { priceText } from '@/test/format'
import type { ShippingRateResponse } from '@/types/checkout'

const address: CheckoutAddressForm = {
  recipientName: 'Ana Costa',
  addressLine1: 'Rua das Flores 1',
  addressLine2: '',
  city: 'Lisboa',
  state: '',
  postalCode: '1000-001',
  country: 'PT',
  phoneCountry: 'PT',
  phone: '912345678'
}

const rate: ShippingRateResponse = {
  rateId: 'rate_1',
  carrier: 'DHL',
  service: 'Express',
  amount: 7.5,
  currency: 'EUR',
  estimatedDays: '2 days'
}

const renderReview = (overrides: Partial<CheckoutAddressForm> = {}, error: string | null = null) =>
  render(<CheckoutReviewSection address={{ ...address, ...overrides }} rate={rate} error={error} />)

describe('CheckoutReviewSection', () => {
  it('shows the recipient, the street, the city with the country and the phone', () => {
    renderReview()

    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText('Rua das Flores 1')).toBeInTheDocument()
    expect(screen.getByText('1000-001 Lisboa · Portugal')).toBeInTheDocument()
    expect(screen.getByText('+351912345678')).toBeInTheDocument()
  })

  it('adds the second address line when there is one', () => {
    renderReview({ addressLine2: 'Andar 2' })

    expect(screen.getByText('Rua das Flores 1, Andar 2')).toBeInTheDocument()
  })

  it('adds the state when there is one', () => {
    renderReview({ state: 'Lisboa District' })

    expect(screen.getByText('1000-001 Lisboa, Lisboa District · Portugal')).toBeInTheDocument()
  })

  it('writes the phone with the dial code of the phone country, not of the address', () => {
    renderReview({ country: 'PT', phoneCountry: 'ES', phone: '612345678' })

    expect(screen.getByText('+34612345678')).toBeInTheDocument()
    expect(screen.getByText('1000-001 Lisboa · Portugal')).toBeInTheDocument()
  })

  it('shows the shipping method with the price', () => {
    renderReview()

    expect(screen.getByText(`DHL · Express · ${priceText(7.5)}`)).toBeInTheDocument()
  })

  it('says the payment is completed on Stripe', () => {
    renderReview()

    expect(screen.getByText('You will complete the payment securely on Stripe.')).toBeInTheDocument()
  })

  it('shows the error when there is one', () => {
    renderReview({}, 'Could not start the payment')

    expect(screen.getByRole('alert')).toHaveTextContent('Could not start the payment')
  })

  it('shows no alert when there is no error', () => {
    renderReview()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
