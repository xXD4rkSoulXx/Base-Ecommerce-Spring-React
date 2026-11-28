import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_USER } from '@/demo/data/people'
import { isDemoSession } from '@/demo/demoSession'
import { startDemo } from '@/demo/startDemo'
import { Login } from '@/pages/Login'
import { useAuthStore } from '@/store/useAuthStore'
import { useCartStore } from '@/store/useCartStore'
import { useWishlistStore } from '@/store/useWishlistStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('@/demo/startDemo', () => ({ startDemo: vi.fn() }))

const initialAuthState = useAuthStore.getInitialState()
const initialCartState = useCartStore.getInitialState()
const initialWishlistState = useWishlistStore.getInitialState()

const user = buildUser()

const LocationProbe = () => <p data-testid="location">{useLocation().pathname}</p>

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    ['/login']
  )

const mockLogin = () =>
  server.use(http.post(apiUrl('/api/auth/login'), () => HttpResponse.json({ user, accessToken: 'new-token' })))

const fillAndSubmit = async (email = 'ana@mail.com', password = 'Abcdefg1') => {
  await userEvent.type(screen.getByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Authenticate' }))
}

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(startDemo).mockResolvedValue(undefined)
    useAuthStore.setState(initialAuthState, true)
    useCartStore.setState(initialCartState, true)
    useWishlistStore.setState(initialWishlistState, true)
    localStorage.clear()
    sessionStorage.clear()
  })

  it('shows the form and the links to the other pages', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: 'Sign In' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Authenticate' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Try the admin demo' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'Request access →' })).toHaveAttribute('href', '/register')
  })

  describe('validation', () => {
    it('asks for the email and the password and sends nothing', async () => {
      let requested = false
      server.use(
        http.post(apiUrl('/api/auth/login'), () => {
          requested = true

          return HttpResponse.json({ user, accessToken: 'token' })
        })
      )
      renderPage()

      await userEvent.click(screen.getByRole('button', { name: 'Authenticate' }))

      expect(await screen.findByText('Email is required')).toBeInTheDocument()
      expect(screen.getByText('Password is required')).toBeInTheDocument()
      expect(requested).toBe(false)
    })

    it('rejects an invalid email', async () => {
      renderPage()

      await fillAndSubmit('not-an-email')

      expect(await screen.findByText('Invalid email format')).toBeInTheDocument()
    })
  })

  describe('signing in', () => {
    it('stores the session and goes to the home page', async () => {
      mockLogin()
      renderPage()

      await fillAndSubmit()

      expect(await screen.findByTestId('location')).toHaveTextContent('/')
      expect(useAuthStore.getState().user).toEqual(user)
      expect(useAuthStore.getState().accessToken).toBe('new-token')
    })

    it('sends the email and the password', async () => {
      let body: unknown
      server.use(
        http.post(apiUrl('/api/auth/login'), async ({ request }) => {
          body = await request.json()

          return HttpResponse.json({ user, accessToken: 'token' })
        })
      )
      renderPage()

      await fillAndSubmit('ana@mail.com', 'Abcdefg1')

      await waitFor(() => expect(body).toEqual({ email: 'ana@mail.com', password: 'Abcdefg1' }))
    })

    it('shows the message the server sends', async () => {
      server.use(
        http.post(apiUrl('/api/auth/login'), () => HttpResponse.json({ message: 'Bad credentials' }, { status: 401 }))
      )
      renderPage()

      await fillAndSubmit()

      expect(await screen.findByRole('alert')).toHaveTextContent('Bad credentials')
      expect(useAuthStore.getState().user).toBeNull()
    })

    it('shows a default message when the server sends none', async () => {
      server.use(http.post(apiUrl('/api/auth/login'), () => new HttpResponse(null, { status: 401 })))
      renderPage()

      await fillAndSubmit()

      expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials')
    })

    it('blocks the form while it authenticates', async () => {
      server.use(
        http.post(apiUrl('/api/auth/login'), async () => {
          await delay(100)

          return HttpResponse.json({ user, accessToken: 'token' })
        })
      )
      renderPage()

      await fillAndSubmit()

      expect(await screen.findByRole('button', { name: 'Authenticating...' })).toBeDisabled()
      expect(screen.getByLabelText('Email')).toBeDisabled()
      expect(screen.getByLabelText('Password')).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Try the admin demo' })).toBeDisabled()
      expect(await screen.findByTestId('location')).toBeInTheDocument()
    })
  })

  describe('admin demo', () => {
    it('starts the demo and opens the admin console', async () => {
      renderPage()

      await userEvent.click(screen.getByRole('button', { name: 'Try the admin demo' }))

      expect(await screen.findByTestId('location')).toHaveTextContent('/admin')
      expect(startDemo).toHaveBeenCalledOnce()
      expect(useAuthStore.getState().user).toEqual(DEMO_USER)
      expect(isDemoSession()).toBe(true)
    })

    it('blocks the buttons while the demo loads', async () => {
      let finish: () => void = () => {}
      vi.mocked(startDemo).mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))
      renderPage()

      await userEvent.click(screen.getByRole('button', { name: 'Try the admin demo' }))

      expect(await screen.findByRole('button', { name: 'Loading demo...' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Authenticate' })).toBeDisabled()

      finish()

      expect(await screen.findByTestId('location')).toHaveTextContent('/admin')
    })

    it('says the demo could not start and keeps the session closed', async () => {
      vi.mocked(startDemo).mockRejectedValue(new Error('worker failed'))
      renderPage()

      await userEvent.click(screen.getByRole('button', { name: 'Try the admin demo' }))

      expect(await screen.findByText('Could not start the demo')).toBeInTheDocument()
      expect(useAuthStore.getState().user).toBeNull()
      expect(screen.getByRole('button', { name: 'Try the admin demo' })).toBeEnabled()
    })
  })
})
