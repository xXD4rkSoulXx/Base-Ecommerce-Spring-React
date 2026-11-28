import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CheckoutShippingSection } from '@/components/section/CheckoutShippingSection'
import type { ShippingRateResponse } from '@/types/checkout'

const rates: ShippingRateResponse[] = [
  { rateId: 'rate_1', carrier: 'DHL', service: 'Express', amount: 7.5, currency: 'EUR', estimatedDays: '2 days' },
  { rateId: 'rate_2', carrier: 'CTT', service: 'Standard', amount: 3, currency: 'EUR', estimatedDays: '5 days' }
]

const renderSection = (selectedRateId: string) => {
  const onSelect = vi.fn()

  render(<CheckoutShippingSection rates={rates} selectedRateId={selectedRateId} onSelect={onSelect} />)

  return onSelect
}

describe('CheckoutShippingSection', () => {
  it('lists every rate', () => {
    renderSection('rate_1')

    expect(screen.getByText('DHL · Express')).toBeInTheDocument()
    expect(screen.getByText('CTT · Standard')).toBeInTheDocument()
  })

  it('checks only the selected rate', () => {
    renderSection('rate_2')

    const [first, second] = screen.getAllByRole('radio')

    expect(first).not.toBeChecked()
    expect(second).toBeChecked()
  })

  it('checks none when the selected rate is not in the list', () => {
    renderSection('')

    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).not.toBeChecked()
    }
  })

  it('reports the id of the rate that was chosen', async () => {
    const onSelect = renderSection('rate_1')

    await userEvent.click(screen.getByText('CTT · Standard'))

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('rate_2')
  })
})
