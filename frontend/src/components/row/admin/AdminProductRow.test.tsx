import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminProductRow } from '@/components/row/admin/AdminProductRow'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import type { AdminProductSummaryResponse } from '@/types/admin/adminProduct'

const product: AdminProductSummaryResponse = {
  id: 5,
  ref: 'JKT-01',
  name: 'Rain Jacket',
  category: 'OUTERWEAR',
  price: 49.9,
  discountPercentage: 0,
  active: true,
  totalStock: 37,
  skuCount: 3,
  lowStockSkus: 0
}

const renderRow = (overrides: Partial<AdminProductSummaryResponse> = {}, canEdit = true) =>
  renderWithProviders(
    <table>
      <tbody>
        <AdminProductRow product={{ ...product, ...overrides }} canEdit={canEdit} />
      </tbody>
    </table>
  )

describe('AdminProductRow', () => {
  it('shows the name, the ref, the category, the price and the stock', () => {
    renderRow()

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('JKT-01')).toBeInTheDocument()
    expect(screen.getByText('Outerwear')).toBeInTheDocument()
    expect(screen.getByText(priceText(49.9))).toBeInTheDocument()
    expect(screen.getByText('37')).toBeInTheDocument()
    expect(screen.getByText('3 variants')).toBeInTheDocument()
  })

  it('uses the singular for one variant', () => {
    renderRow({ skuCount: 1 })

    expect(screen.getByText('1 variant')).toBeInTheDocument()
  })

  it('shows the cover when there is one', () => {
    const { container } = renderRow({ cover: '/img/jacket.webp' })

    expect(container.querySelector('img')).toHaveAttribute('src', '/img/jacket.webp')
  })

  it('shows no image when there is no cover', () => {
    const { container } = renderRow()

    expect(container.querySelector('img')).not.toBeInTheDocument()
  })

  it('shows the discount only when there is one', () => {
    renderRow({ discountPercentage: 15 })

    expect(screen.getByText('-15%')).toBeInTheDocument()
  })

  it('shows no discount when it is zero', () => {
    renderRow()

    expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument()
  })

  it('shows no flags for a healthy product', () => {
    renderRow()

    expect(screen.queryByText('Archived')).not.toBeInTheDocument()
    expect(screen.queryByText(/^Featured/)).not.toBeInTheDocument()
    expect(screen.queryByText('Low stock')).not.toBeInTheDocument()
    expect(screen.queryByText('No variants')).not.toBeInTheDocument()
  })

  it('flags an archived product', () => {
    renderRow({ active: false })

    expect(screen.getByText('Archived')).toBeInTheDocument()
  })

  it('flags the featured slot on the left and on the right', () => {
    renderRow({ featuredSlot: 'LEFT' })
    expect(screen.getByText('Featured · Left')).toBeInTheDocument()
  })

  it('flags the featured slot on the right', () => {
    renderRow({ featuredSlot: 'RIGHT' })

    expect(screen.getByText('Featured · Right')).toBeInTheDocument()
  })

  it('flags low stock', () => {
    renderRow({ lowStockSkus: 2 })

    expect(screen.getByText('Low stock')).toBeInTheDocument()
  })

  it('flags a product without variants', () => {
    renderRow({ skuCount: 0, totalStock: 0 })

    expect(screen.getByText('No variants')).toBeInTheDocument()
  })

  it('offers to edit when the admin can edit', () => {
    renderRow()

    expect(screen.getByRole('link', { name: /Edit/ })).toHaveAttribute('href', '/admin/products/5')
  })

  it('only offers to view when the admin cannot edit', () => {
    renderRow({}, false)

    expect(screen.getByRole('link', { name: /View/ })).toHaveAttribute('href', '/admin/products/5')
    expect(screen.queryByRole('link', { name: /Edit/ })).not.toBeInTheDocument()
  })
})
