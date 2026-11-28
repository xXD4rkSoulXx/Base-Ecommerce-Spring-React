import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardTopProductsSection } from '@/components/section/admin/AdminDashboardTopProductsSection'
import { renderWithProviders } from '@/test/render'
import type { AdminDashboardTopProductResponse } from '@/types/admin/adminDashboard'

const product = (overrides: Partial<AdminDashboardTopProductResponse> = {}): AdminDashboardTopProductResponse => ({
  productId: 5,
  ref: 'JKT-01',
  name: 'Rain Jacket',
  unitsSold: 42,
  ...overrides
})

const renderSection = (products: AdminDashboardTopProductResponse[]) =>
  renderWithProviders(<AdminDashboardTopProductsSection products={products} />)

describe('AdminDashboardTopProductsSection', () => {
  it('shows the name, the ref and the units sold', () => {
    renderSection([product()])

    expect(screen.getByText('JKT-01')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('links to the product', () => {
    renderSection([product()])

    expect(screen.getByRole('link', { name: 'Rain Jacket' })).toHaveAttribute('href', '/admin/products/5')
  })

  it('shows the cover when there is one', () => {
    const { container } = renderSection([product({ cover: '/img/jacket.webp' })])

    expect(container.querySelector('img')).toHaveAttribute('src', '/img/jacket.webp')
  })

  it('shows an empty square when there is no cover', () => {
    const { container } = renderSection([product()])

    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(container.querySelector('li > div.bg-muted')).toBeInTheDocument()
  })

  it('lists every product', () => {
    renderSection([product(), product({ productId: 6, name: 'Wool Hat', ref: 'HAT-01', unitsSold: 10 })])

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })
})
