import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Footer } from '@/components/layout/Footer'
import { APP_NAME, CONTACT_EMAIL, PRODUCT_CATEGORIES } from '@/constants'
import { renderWithProviders } from '@/test/render'
import { formatCategory } from '@/utils/format'

describe('Footer', () => {
  it('says this is a demo store', () => {
    renderWithProviders(<Footer />)

    expect(screen.getByText(/portfolio project, not a real store/i)).toBeInTheDocument()
  })

  it('links the contact email', () => {
    renderWithProviders(<Footer />)

    expect(screen.getByRole('link', { name: CONTACT_EMAIL })).toHaveAttribute('href', `mailto:${CONTACT_EMAIL}`)
  })

  it('links to the shop filtered by each product category', () => {
    renderWithProviders(<Footer />)

    for (const category of PRODUCT_CATEGORIES) {
      expect(screen.getByRole('link', { name: formatCategory(category) })).toHaveAttribute(
        'href',
        `/shop?category=${category}`
      )
    }
  })

  it('links to the legal and support pages', () => {
    renderWithProviders(<Footer />)

    expect(screen.getByRole('link', { name: 'Returns' })).toHaveAttribute('href', '/returns')
    expect(screen.getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '/faq')
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
  })

  it('groups the links under the Shop, Network and Support headings', () => {
    renderWithProviders(<Footer />)

    const shop = screen.getByRole('heading', { name: 'Shop' }).parentElement as HTMLElement

    expect(within(shop).getByRole('link', { name: 'All' })).toHaveAttribute('href', '/shop')
    expect(screen.getByRole('heading', { name: 'Network' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Support' })).toBeInTheDocument()
  })

  it('shows the current year and the app name in the copyright line', () => {
    renderWithProviders(<Footer />)

    expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()} ${APP_NAME}`))).toBeInTheDocument()
  })
})
