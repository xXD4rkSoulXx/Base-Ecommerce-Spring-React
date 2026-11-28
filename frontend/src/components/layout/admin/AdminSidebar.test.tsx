import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { AdminSidebar } from '@/components/layout/admin/AdminSidebar'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'

const initialState = useAuthStore.getInitialState()

describe('AdminSidebar', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState(initialState, true)
  })

  it('shows the brand, the sections the user can open and the way back to the store', () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'ADMIN', permissions: ['PRODUCTS_READ'] }), 'token')

    renderWithProviders(<AdminSidebar />, ['/admin'])

    expect(screen.getByText('Admin Console')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/admin/products')
    expect(screen.getByRole('button', { name: /back to store/i })).toBeInTheDocument()
  })

  it('does not show sections the user has no permission for', () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'ADMIN', permissions: ['PRODUCTS_READ'] }), 'token')

    renderWithProviders(<AdminSidebar />, ['/admin'])

    expect(screen.queryByRole('link', { name: 'Orders' })).not.toBeInTheDocument()
  })

  it('offers to exit the demo to a demo user', () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'DEMO', permissions: ['PRODUCTS_READ'] }), 'token')

    renderWithProviders(<AdminSidebar />, ['/admin'])

    expect(screen.getByRole('button', { name: /exit demo/i })).toBeInTheDocument()
    expect(screen.getByText('Read-only demo')).toBeInTheDocument()
  })
})
