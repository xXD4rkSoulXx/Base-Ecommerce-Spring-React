import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminBrand } from '@/components/layout/admin/AdminBrand'
import { APP_NAME } from '@/constants'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'

const initialState = useAuthStore.getInitialState()

describe('AdminBrand', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState(initialState, true)
  })

  it('links the app name to the admin home page', () => {
    renderWithProviders(<AdminBrand />)

    expect(screen.getByRole('link', { name: APP_NAME })).toHaveAttribute('href', '/admin')
    expect(screen.getByText('Admin Console')).toBeInTheDocument()
  })

  it('does not say read-only to a regular admin', () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'ADMIN' }), 'token')

    renderWithProviders(<AdminBrand />)

    expect(screen.queryByText('Read-only demo')).not.toBeInTheDocument()
  })

  it('says it is a read-only demo to a demo user', () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'DEMO' }), 'token')

    renderWithProviders(<AdminBrand />)

    expect(screen.getByText('Read-only demo')).toBeInTheDocument()
  })

  it('calls onNavigate when the brand is clicked', async () => {
    const onNavigate = vi.fn()
    renderWithProviders(<AdminBrand onNavigate={onNavigate} />)

    await userEvent.click(screen.getByRole('link', { name: APP_NAME }))

    expect(onNavigate).toHaveBeenCalledOnce()
  })
})
