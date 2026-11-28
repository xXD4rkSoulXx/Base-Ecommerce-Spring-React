import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HomeHeroSection } from '@/components/section/HomeHeroSection'
import { buildProduct } from '@/test/builders'
import { renderWithProviders } from '@/test/render'

const left = buildProduct({ id: 1, name: 'Static Shell Jacket', ref: 'JKT-01', featuredSlot: 'LEFT' })
const right = buildProduct({ id: 2, name: 'Velo Runner 01', ref: 'SHO-01', featuredSlot: 'RIGHT' })
const other = buildProduct({ id: 3, name: 'Plain Tee', ref: 'TEE-01' })

const renderHero = (products: ReturnType<typeof buildProduct>[] | undefined, isLoading = false) =>
  renderWithProviders(<HomeHeroSection products={products} isLoading={isLoading} />)

const skeletons = (container: HTMLElement) => container.querySelectorAll('.animate-pulse')

describe('HomeHeroSection', () => {
  it('renders nothing when nothing is featured and it is not loading', () => {
    const { container } = renderHero([other])

    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when there are no products', () => {
    const { container } = renderHero(undefined)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows the headline and the link to the shop', () => {
    renderHero([left, right])

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Raw\s*Urban\s*Static/)
    expect(screen.getByRole('link', { name: 'Shop Collection' })).toHaveAttribute('href', '/shop')
  })

  it('shows both featured products in two columns', () => {
    const { container } = renderHero([left, right, other])

    expect(screen.getByText('Static Shell Jacket')).toBeInTheDocument()
    expect(screen.getByText('Velo Runner 01')).toBeInTheDocument()
    expect(screen.queryByText('Plain Tee')).not.toBeInTheDocument()
    expect(container.querySelector('.lg\\:col-span-7')).toHaveClass('sm:grid-cols-2')
  })

  it('shows only the left product in one column', () => {
    const { container } = renderHero([left, other])

    expect(screen.getByText('Static Shell Jacket')).toBeInTheDocument()
    expect(container.querySelector('.lg\\:col-span-7')).toHaveClass('grid-cols-1')
  })

  it('shows only the right product in one column', () => {
    const { container } = renderHero([right])

    expect(screen.getByText('Velo Runner 01')).toBeInTheDocument()
    expect(container.querySelector('.lg\\:col-span-7')).toHaveClass('grid-cols-1')
  })

  it('shows two placeholders and the headline while loading', () => {
    const { container } = renderHero(undefined, true)

    expect(skeletons(container)).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Shop Collection' })).toBeInTheDocument()
    expect(container.querySelector('.lg\\:col-span-7')).toHaveClass('sm:grid-cols-2')
  })

  it('keeps the placeholders next to a product that already arrived', () => {
    const { container } = renderHero([left], true)

    expect(skeletons(container)).toHaveLength(2)
    expect(screen.getByText('Static Shell Jacket')).toBeInTheDocument()
  })

  it('has no placeholders once it loaded', () => {
    const { container } = renderHero([left, right])

    expect(skeletons(container)).toHaveLength(0)
  })
})
