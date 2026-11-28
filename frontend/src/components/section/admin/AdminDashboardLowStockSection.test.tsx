import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardLowStockSection } from '@/components/section/admin/AdminDashboardLowStockSection'
import { renderWithProviders } from '@/test/render'
import type { AdminDashboardLowStockResponse } from '@/types/admin/adminDashboard'

const item = (overrides: Partial<AdminDashboardLowStockResponse> = {}): AdminDashboardLowStockResponse => ({
  skuId: 7,
  productId: 5,
  productName: 'Rain Jacket',
  ref: 'JKT-01',
  size: 'M',
  color: 'BLACK',
  stock: 2,
  ...overrides
})

const renderSection = (items: AdminDashboardLowStockResponse[]) =>
  renderWithProviders(<AdminDashboardLowStockSection items={items} />)

describe('AdminDashboardLowStockSection', () => {
  it('shows the product, the ref, the size, the colour and the stock', () => {
    renderSection([item()])

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('JKT-01 · M BLACK')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('writes shoe sizes without the underscore', () => {
    renderSection([item({ size: '_42' })])

    expect(screen.getByText('JKT-01 · 42 BLACK')).toBeInTheDocument()
  })

  it('lists every item', () => {
    renderSection([item(), item({ skuId: 8, productName: 'Wool Hat', ref: 'HAT-01' })])

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('links to the stock page searching for the ref', () => {
    renderSection([item()])

    expect(screen.getByRole('link', { name: 'Rain Jacket' })).toHaveAttribute('href', '/admin/stock?q=JKT-01')
  })

  it('encodes the ref in the link', () => {
    renderSection([item({ ref: 'JKT 01/A' })])

    expect(screen.getByRole('link', { name: 'Rain Jacket' })).toHaveAttribute('href', '/admin/stock?q=JKT%2001%2FA')
  })

  it('shows an item that ran out in pink', () => {
    renderSection([item({ stock: 0 })])

    expect(screen.getByText('0')).toHaveClass('text-neon-pink')
  })

  it('shows an item that is only low in yellow', () => {
    renderSection([item({ stock: 3 })])

    expect(screen.getByText('3')).toHaveClass('text-neon-yellow')
  })
})
