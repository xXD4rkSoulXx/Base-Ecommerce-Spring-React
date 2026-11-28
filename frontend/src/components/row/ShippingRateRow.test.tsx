import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ShippingRateRow } from '@/components/row/ShippingRateRow'
import { priceText } from '@/test/format'
import type { ShippingRateResponse } from '@/types/checkout'

const rate: ShippingRateResponse = {
  rateId: 'rate_1',
  carrier: 'DHL',
  service: 'Express',
  amount: 7.5,
  currency: 'EUR',
  estimatedDays: '2 days'
}

describe('ShippingRateRow', () => {
  it('shows the carrier, the service, the delivery time and the price', () => {
    render(<ShippingRateRow rate={rate} selected={false} onSelect={vi.fn()} />)

    expect(screen.getByText('DHL · Express')).toBeInTheDocument()
    expect(screen.getByText('Delivery: 2 days')).toBeInTheDocument()
    expect(screen.getByText(priceText(7.5))).toBeInTheDocument()
  })

  it('is not checked when it is not the selected one', () => {
    render(<ShippingRateRow rate={rate} selected={false} onSelect={vi.fn()} />)

    expect(screen.getByRole('radio')).not.toBeChecked()
  })

  it('is checked when it is the selected one', () => {
    render(<ShippingRateRow rate={rate} selected onSelect={vi.fn()} />)

    expect(screen.getByRole('radio')).toBeChecked()
  })

  it('is selected by clicking anywhere on the row', async () => {
    const onSelect = vi.fn()
    render(<ShippingRateRow rate={rate} selected={false} onSelect={onSelect} />)

    await userEvent.click(screen.getByText('DHL · Express'))

    expect(onSelect).toHaveBeenCalledOnce()
  })
})
