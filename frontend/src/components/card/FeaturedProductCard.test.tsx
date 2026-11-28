import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FeaturedProductCard } from '@/components/card/FeaturedProductCard'
import { buildProduct } from '@/test/builders'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'

describe('FeaturedProductCard', () => {
  it('shows the product data and links to its page', () => {
    renderWithProviders(<FeaturedProductCard product={buildProduct()} />)

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('REF: REF-1')).toBeInTheDocument()
    expect(screen.getByText(priceText(100))).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/product/1')
  })

  it('does not show a discount badge without discount', () => {
    renderWithProviders(<FeaturedProductCard product={buildProduct()} />)

    expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument()
  })

  it('shows the discount badge and the discounted price', () => {
    renderWithProviders(<FeaturedProductCard product={buildProduct({ discountPercentage: 20 })} />)

    expect(screen.getByText('-20%')).toBeInTheDocument()
    expect(screen.getByText(priceText(80))).toBeInTheDocument()
  })

  it('loads the cover image right away when it is the main card', () => {
    const { container } = renderWithProviders(<FeaturedProductCard product={buildProduct()} />)

    expect(container.querySelector('img')).toHaveAttribute('src', '/covers/rain-jacket.webp')
    expect(container.querySelector('img')).not.toHaveAttribute('loading')
  })

  it('loads the cover image lazily and shifts down when it is the secondary card', () => {
    const { container } = renderWithProviders(<FeaturedProductCard product={buildProduct()} secondary />)

    expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy')
    expect(screen.getByRole('link')).toHaveClass('lg:translate-y-24')
  })
})
