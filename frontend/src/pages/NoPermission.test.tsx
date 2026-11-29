import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { APP_NAME } from '@/constants'
import { NoPermission } from '@/pages/NoPermission'
import { renderWithProviders } from '@/test/render'

describe('NoPermission', () => {
  it('tells the user access was denied with the 403 code', () => {
    renderWithProviders(<NoPermission />, ['/no-permission'])

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('403')
    expect(screen.getByRole('heading', { level: 2, name: 'Rejected' })).toBeInTheDocument()
    expect(screen.getByText(/doesn't grant entry to this area/)).toBeInTheDocument()
  })

  it('sets the page title', () => {
    renderWithProviders(<NoPermission />, ['/no-permission'])

    expect(document.title).toBe(`Access Denied - ${APP_NAME}`)
  })

  it('offers a way back to the home page', () => {
    renderWithProviders(<NoPermission />, ['/no-permission'])

    expect(screen.getByRole('link', { name: 'Return to Grid' })).toHaveAttribute('href', '/')
  })
})
