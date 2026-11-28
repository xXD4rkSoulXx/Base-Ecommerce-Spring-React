import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { Route, Routes, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Register } from '@/pages/Register'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const LocationProbe = () => <p data-testid="location">{useLocation().pathname}</p>

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    ['/register']
  )

interface FormValues {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  confirmPassword?: string
  accept?: boolean
}

const fillForm = async ({
  firstName = 'Ana',
  lastName = 'Costa',
  email = 'ana@mail.com',
  password = 'Abcdefg1',
  confirmPassword = password,
  accept = true
}: FormValues = {}) => {
  await userEvent.type(screen.getByLabelText('First name'), firstName)
  await userEvent.type(screen.getByLabelText('Last name'), lastName)
  await userEvent.type(screen.getByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.type(screen.getByLabelText('Confirm Password'), confirmPassword)

  if (accept) {
    await userEvent.click(screen.getByRole('checkbox'))
  }
}

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create Operator' }))

describe('Register', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the form, the perks and the links to the other pages', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: 'Join the Signal' })).toBeInTheDocument()
    expect(screen.getByText('Cart synced across all your devices')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: 'Sign in →' })).toHaveAttribute('href', '/login')
  })

  describe('validation', () => {
    it('asks for every field and sends nothing', async () => {
      let requested = false
      server.use(
        http.post(apiUrl('/api/auth/register'), () => {
          requested = true

          return new HttpResponse(null, { status: 201 })
        })
      )
      renderPage()

      await submit()

      expect(await screen.findByText('First name is required')).toBeInTheDocument()
      expect(screen.getByText('Last name is required')).toBeInTheDocument()
      expect(screen.getByText('Email is required')).toBeInTheDocument()
      expect(screen.getByText('Password is required')).toBeInTheDocument()
      expect(screen.getByText('Please confirm your password')).toBeInTheDocument()
      expect(screen.getByText('You must accept the Network Protocol to continue.')).toBeInTheDocument()
      expect(requested).toBe(false)
    })

    it('rejects an invalid email', async () => {
      renderPage()

      await fillForm({ email: 'not-an-email' })
      await submit()

      expect(await screen.findByText('Invalid email format')).toBeInTheDocument()
    })

    it('rejects a weak password', async () => {
      renderPage()

      await fillForm({ password: 'abcdefgh' })
      await submit()

      expect(await screen.findByText('Password must contain uppercase, lowercase and number')).toBeInTheDocument()
    })

    it('rejects a confirmation that does not match', async () => {
      renderPage()

      await fillForm({ confirmPassword: 'Different1' })
      await submit()

      expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument()
    })

    it('asks to accept the terms', async () => {
      renderPage()

      await fillForm({ accept: false })
      await submit()

      expect(await screen.findByText('You must accept the Network Protocol to continue.')).toBeInTheDocument()
      expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true')
    })
  })

  describe('creating the account', () => {
    it('sends the data without the confirmation, warns the user and goes to the login', async () => {
      let body: unknown
      server.use(
        http.post(apiUrl('/api/auth/register'), async ({ request }) => {
          body = await request.json()

          return new HttpResponse(null, { status: 201 })
        })
      )
      renderPage()

      await fillForm()
      await submit()

      expect(await screen.findByTestId('location')).toHaveTextContent('/login')
      expect(body).toEqual({ email: 'ana@mail.com', password: 'Abcdefg1', firstName: 'Ana', lastName: 'Costa' })
      expect(toast.success).toHaveBeenCalledWith('Account created. Please sign in.')
    })

    it('shows the message the server sends and stays on the page', async () => {
      server.use(
        http.post(apiUrl('/api/auth/register'), () =>
          HttpResponse.json({ message: 'Email already registered' }, { status: 409 })
        )
      )
      renderPage()

      await fillForm()
      await submit()

      expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered')
      expect(screen.queryByTestId('location')).not.toBeInTheDocument()
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('shows a default message when the server sends none', async () => {
      server.use(http.post(apiUrl('/api/auth/register'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      await fillForm()
      await submit()

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not create the account')
    })

    it('blocks the form while it creates the account', async () => {
      server.use(
        http.post(apiUrl('/api/auth/register'), async () => {
          await delay(100)

          return new HttpResponse(null, { status: 201 })
        })
      )
      renderPage()

      await fillForm()
      await submit()

      expect(await screen.findByRole('button', { name: 'Creating...' })).toBeDisabled()
      expect(screen.getByLabelText('First name')).toBeDisabled()
      expect(screen.getByLabelText('Email')).toBeDisabled()
      expect(screen.getByRole('checkbox')).toBeDisabled()
      await waitFor(() => expect(screen.getByTestId('location')).toBeInTheDocument())
    })
  })
})
