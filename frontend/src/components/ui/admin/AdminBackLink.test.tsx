import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminBackLink } from '@/components/ui/admin/AdminBackLink'
import { renderWithProviders } from '@/test/render'

describe('AdminBackLink', () => {
  it('links to the given page with the given text', () => {
    renderWithProviders(<AdminBackLink to="/admin/products">Back to products</AdminBackLink>)

    expect(screen.getByRole('link', { name: 'Back to products' })).toHaveAttribute('href', '/admin/products')
  })
})
