import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrderItemRow } from '@/components/row/OrderItemRow'
import { priceText } from '@/test/format'
import type { OrderItemResponse } from '@/types/order'

const item: OrderItemResponse = {
  id: 11,
  ref: 'REF-11',
  productName: 'Rain Jacket',
  color: 'BLACK',
  size: 'M',
  quantity: 2,
  unitPrice: 50,
  lineTotal: 100,
  returnableQuantity: 2
}

describe('OrderItemRow', () => {
  it('shows the ref, the name, the size, the colour, the quantity and the line total', () => {
    render(<OrderItemRow item={item} />)

    expect(screen.getByText('REF-11')).toBeInTheDocument()
    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('M · BLACK · Qty 2')).toBeInTheDocument()
    expect(screen.getByText(priceText(100))).toBeInTheDocument()
  })

  it('shows a shoe size without the underscore', () => {
    render(<OrderItemRow item={{ ...item, size: '_42' }} />)

    expect(screen.getByText('42 · BLACK · Qty 2')).toBeInTheDocument()
  })

  it('writes "One size" for one-size items', () => {
    render(<OrderItemRow item={{ ...item, size: 'ONE_SIZE' }} />)

    expect(screen.getByText('One size · BLACK · Qty 2')).toBeInTheDocument()
  })

  it('shows the image when there is one', () => {
    const { container } = render(<OrderItemRow item={{ ...item, imagePath: '/img/jacket.webp' }} />)

    expect(container.querySelector('img')).toHaveAttribute('src', '/img/jacket.webp')
  })

  it('shows no image when there is none', () => {
    const { container } = render(<OrderItemRow item={item} />)

    expect(container.querySelector('img')).not.toBeInTheDocument()
  })
})
