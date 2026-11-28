import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminLeaveButton } from '@/components/layout/admin/AdminLeaveButton'
import { isDemoSession, markDemoSession } from '@/demo/demoSession'
import { stopDemo } from '@/demo/startDemo'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'

vi.mock('@/demo/startDemo', () => ({
  stopDemo: vi.fn()
}))

const initialState = useAuthStore.getInitialState()

const renderButton = (onNavigate?: () => void) =>
  renderWithProviders(
    <Routes>
      <Route path="/" element={<p>Home page</p>} />
      <Route path="/login" element={<p>Login page</p>} />
      <Route path="/admin" element={<AdminLeaveButton onNavigate={onNavigate} />} />
    </Routes>,
    ['/admin']
  )

describe('AdminLeaveButton', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    useAuthStore.setState(initialState, true)
    vi.clearAllMocks()
  })

  it('offers to go back to the store to a regular admin', () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'ADMIN' }), 'token')

    renderButton()

    expect(screen.getByRole('button', { name: /back to store/i })).toBeInTheDocument()
  })

  it('goes back to the store and keeps the session of a regular admin', async () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'ADMIN' }), 'token')
    renderButton()

    await userEvent.click(screen.getByRole('button', { name: /back to store/i }))

    expect(screen.getByText('Home page')).toBeInTheDocument()
    expect(useAuthStore.getState().user).not.toBeNull()
    expect(stopDemo).not.toHaveBeenCalled()
  })

  it('offers to exit the demo to a demo user', () => {
    useAuthStore.getState().setAuth(buildUser({ role: 'DEMO' }), 'token')

    renderButton()

    expect(screen.getByRole('button', { name: /exit demo/i })).toBeInTheDocument()
  })

  it('ends the demo session and goes to the login page', async () => {
    markDemoSession()
    useAuthStore.getState().setAuth(buildUser({ role: 'DEMO' }), 'token')
    renderButton()

    await userEvent.click(screen.getByRole('button', { name: /exit demo/i }))

    expect(screen.getByText('Login page')).toBeInTheDocument()
    expect(useAuthStore.getState().user).toBeNull()
    expect(stopDemo).toHaveBeenCalledOnce()
    expect(isDemoSession()).toBe(false)
  })

  it('calls onNavigate before leaving', async () => {
    const onNavigate = vi.fn()
    useAuthStore.getState().setAuth(buildUser({ role: 'ADMIN' }), 'token')
    renderButton(onNavigate)

    await userEvent.click(screen.getByRole('button', { name: /back to store/i }))

    expect(onNavigate).toHaveBeenCalledOnce()
  })
})
