import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrderTotalsSection } from '@/components/section/OrderTotalsSection'
import { priceText } from '@/test/format'
import type { OrderDetailsResponse } from '@/types/order'

const order = {
  subtotal: 100,
  discountAmount: 0,
  shippingCost: 5,
  taxAmount: 23,
  totalAmount: 128
} as OrderDetailsResponse

const valueOf = (label: string) => screen.getByText(label).nextElementSibling?.textContent?.replace(/\s/g, ' ')

describe('OrderTotalsSection', () => {
  it('shows the subtotal, the shipping, the tax and the total', () => {
    render(<OrderTotalsSection order={order} />)

    expect(valueOf('Subtotal')).toBe(priceText(100))
    expect(valueOf('Shipping')).toBe(priceText(5))
    expect(valueOf('Tax')).toBe(priceText(23))
    expect(screen.getByText(priceText(128))).toBeInTheDocument()
  })

  it('hides the discount when there is none', () => {
    render(<OrderTotalsSection order={order} />)

    expect(screen.queryByText(/^Discount/)).not.toBeInTheDocument()
  })

  it('shows the discount with the code', () => {
    render(<OrderTotalsSection order={{ ...order, discountAmount: 10, discountCode: 'SAVE10' }} />)

    expect(valueOf('Discount (SAVE10)')).toBe(`-${priceText(10)}`)
  })

  it('shows the discount without a code', () => {
    render(<OrderTotalsSection order={{ ...order, discountAmount: 10 }} />)

    expect(valueOf('Discount')).toBe(`-${priceText(10)}`)
  })
})
