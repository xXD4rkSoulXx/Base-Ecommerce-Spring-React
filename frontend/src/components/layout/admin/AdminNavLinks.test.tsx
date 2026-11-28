import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminNavLinks } from '@/components/layout/admin/AdminNavLinks'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import type { Permission } from '@/types/user'

const initialState = useAuthStore.getInitialState()

const renderLinks = (permissions: Permission[], props: Parameters<typeof AdminNavLinks>[0] = {}, entry = '/admin') => {
  useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

  return renderWithProviders(<AdminNavLinks {...props} />, [entry])
}

describe('AdminNavLinks', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState(initialState, true)
  })

  it('shows only the sections the user has permission for', () => {
    renderLinks(['DASHBOARD_READ', 'ORDERS_READ'])

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['Dashboard', 'Orders'])
  })

  it('shows nothing to a user without admin permissions', () => {
    renderLinks([])

    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('links each section to its page', () => {
    renderLinks(['DASHBOARD_READ', 'PRODUCTS_READ', 'AUDIT_READ'])

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/admin/products')
    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveAttribute('href', '/admin/audit')
  })

  it('marks only the current section as active', () => {
    renderLinks(['DASHBOARD_READ', 'ORDERS_READ'], {}, '/admin/orders')

    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
  })

  it('marks the dashboard as active on the admin home page', () => {
    renderLinks(['DASHBOARD_READ', 'ORDERS_READ'], {}, '/admin')

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  })

  it('calls onNavigate when a link is clicked', async () => {
    const onNavigate = vi.fn()
    renderLinks(['ORDERS_READ'], { onNavigate })

    await userEvent.click(screen.getByRole('link', { name: 'Orders' }))

    expect(onNavigate).toHaveBeenCalledOnce()
  })

  it('applies the given class name to the navigation', () => {
    renderLinks(['ORDERS_READ'], { className: 'custom-class' })

    expect(screen.getByRole('navigation')).toHaveClass('custom-class')
  })
})
