import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminStockRow } from '@/components/row/admin/AdminStockRow'
import type { AdminStockItemResponse } from '@/types/admin/adminStock'

const item: AdminStockItemResponse = {
  skuId: 7,
  productId: 5,
  productName: 'Rain Jacket',
  productRef: 'JKT-01',
  size: 'M',
  color: 'BLACK',
  stock: 24,
  lowStock: false
}

const renderRow = (overrides: Partial<AdminStockItemResponse> = {}, canEdit = true) => {
  const onEdit = vi.fn()
  const target = { ...item, ...overrides }

  const view = render(
    <table>
      <tbody>
        <AdminStockRow item={target} canEdit={canEdit} onEdit={onEdit} />
      </tbody>
    </table>
  )

  return { onEdit, target, ...view }
}

describe('AdminStockRow', () => {
  it('shows the product, the ref, the size, the colour and the stock', () => {
    renderRow()

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('JKT-01')).toBeInTheDocument()
    expect(screen.getByText('M · BLACK')).toBeInTheDocument()
    expect(screen.getByText('24')).toBeInTheDocument()
  })

  it('writes shoe sizes without the underscore', () => {
    renderRow({ size: '_42' })

    expect(screen.getByText('42 · BLACK')).toBeInTheDocument()
  })

  it('shows the cover only when there is one', () => {
    const { container } = renderRow({ cover: '/img/a.webp' })

    expect(container.querySelector('img')).toHaveAttribute('src', '/img/a.webp')
  })

  it('shows no warning when the stock is fine', () => {
    renderRow()

    expect(screen.queryByText('Low stock')).not.toBeInTheDocument()
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument()
  })

  it('warns about low stock', () => {
    renderRow({ stock: 2, lowStock: true })

    expect(screen.getByText('Low stock')).toBeInTheDocument()
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument()
  })

  it('warns that it is out of stock, and only that', () => {
    renderRow({ stock: 0, lowStock: true })

    expect(screen.getByText('Out of stock')).toBeInTheDocument()
    expect(screen.queryByText('Low stock')).not.toBeInTheDocument()
  })

  it('edits the item', async () => {
    const { onEdit, target } = renderRow()

    await userEvent.click(screen.getByRole('button', { name: 'Update' }))

    expect(onEdit).toHaveBeenCalledExactlyOnceWith(target)
  })

  it('has no button when the admin cannot edit', () => {
    renderRow({}, false)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
