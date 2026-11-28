import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RelatedProductsSection } from '@/components/section/RelatedProductsSection'
import { buildProduct } from '@/test/builders'
import { renderWithProviders } from '@/test/render'

describe('RelatedProductsSection', () => {
  it('renders nothing while the products are not loaded', () => {
    const { container } = renderWithProviders(<RelatedProductsSection products={undefined} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when there are no related products', () => {
    const { container } = renderWithProviders(<RelatedProductsSection products={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows the heading and a card for each product', () => {
    renderWithProviders(
      <RelatedProductsSection
        products={[buildProduct({ id: 1, name: 'Rain Jacket' }), buildProduct({ id: 2, name: 'Wool Hat' })]}
      />
    )

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Related Objects')
    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('Wool Hat')).toBeInTheDocument()
  })
})
