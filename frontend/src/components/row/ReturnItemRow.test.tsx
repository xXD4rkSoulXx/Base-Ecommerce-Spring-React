import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReturnItemRow } from '@/components/row/ReturnItemRow'
import type { OrderItemResponse } from '@/types/order'

const item: OrderItemResponse = {
  id: 11,
  ref: 'REF-11',
  productName: 'Rain Jacket',
  color: 'BLACK',
  size: 'M',
  quantity: 3,
  unitPrice: 50,
  lineTotal: 150,
  returnableQuantity: 2
}

const renderRow = (quantity: number, overrides: Partial<OrderItemResponse> = {}) => {
  const onChange = vi.fn()

  render(<ReturnItemRow item={{ ...item, ...overrides }} quantity={quantity} onChange={onChange} />)

  return onChange
}

const increase = () => screen.getByRole('button', { name: 'Increase quantity' })
const decrease = () => screen.getByRole('button', { name: 'Decrease quantity' })

describe('ReturnItemRow', () => {
  it('shows the name, the size, the colour and how many can be returned', () => {
    renderRow(0)

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('M · BLACK · 2 returnable')).toBeInTheDocument()
  })

  it('shows the quantity chosen', () => {
    renderRow(1)

    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('asks for one more when increasing', async () => {
    const onChange = renderRow(1)

    await userEvent.click(increase())

    expect(onChange).toHaveBeenCalledExactlyOnceWith(2)
  })

  it('asks for one less when decreasing', async () => {
    const onChange = renderRow(1)

    await userEvent.click(decrease())

    expect(onChange).toHaveBeenCalledExactlyOnceWith(0)
  })

  it('cannot go below zero', () => {
    renderRow(0)

    expect(decrease()).toBeDisabled()
    expect(increase()).toBeEnabled()
  })

  it('cannot go above what is returnable', () => {
    renderRow(2)

    expect(increase()).toBeDisabled()
    expect(decrease()).toBeEnabled()
  })

  it('cannot change at all when nothing is returnable', () => {
    renderRow(0, { returnableQuantity: 0 })

    expect(increase()).toBeDisabled()
    expect(decrease()).toBeDisabled()
  })

  it('shows the image only when there is one', () => {
    const { container } = render(
      <ReturnItemRow item={{ ...item, imagePath: '/img/jacket.webp' }} quantity={0} onChange={vi.fn()} />
    )

    expect(container.querySelector('img')).toHaveAttribute('src', '/img/jacket.webp')
  })
})
