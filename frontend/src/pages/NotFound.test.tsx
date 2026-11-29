import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { APP_NAME } from '@/constants'
import { NotFound } from '@/pages/NotFound'
import { renderWithProviders } from '@/test/render'

describe('NotFound', () => {
  it('tells the user the page does not exist with the 404 code', () => {
    renderWithProviders(<NotFound />, ['/some/missing/page'])

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('404')
  })

  it('shows the address that was not found', () => {
    renderWithProviders(<NotFound />, ['/some/missing/page'])

    expect(screen.getByText('/some/missing/page')).toBeInTheDocument()
  })

  it('sets the page title', () => {
    renderWithProviders(<NotFound />, ['/some/missing/page'])

    expect(document.title).toBe(`Page Not Found - ${APP_NAME}`)
  })

  it('offers a way back to the home page and to the shop', () => {
    renderWithProviders(<NotFound />, ['/some/missing/page'])

    expect(screen.getByRole('link', { name: 'Return to Grid' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Browse Drops' })).toHaveAttribute('href', '/shop')
  })
})
