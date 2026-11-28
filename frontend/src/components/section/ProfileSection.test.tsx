import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProfileSection } from '@/components/section/ProfileSection'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { formatDate } from '@/utils/format'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))
vi.mock('@/demo/startDemo', () => ({ stopDemo: vi.fn() }))

const initialState = useAuthStore.getInitialState()

const profile = {
  user: buildUser({ firstName: 'Ana', lastName: 'Costa', email: 'ana@mail.com' }),
  createdAt: '2026-01-10T10:00:00Z',
  totalOrders: 3
}

const mockProfile = () => server.use(http.get(apiUrl('/api/users/me'), () => HttpResponse.json(profile)))

const renderSection = () => renderWithProviders(<ProfileSection />)

describe('ProfileSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState(initialState, true)
    useAuthStore.getState().setAuth(buildUser(), 'token')
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    mockProfile()
  })

  it('shows a loading message and then the profile', async () => {
    renderSection()

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByText('Ana Costa')).toBeInTheDocument()
  })

  it('says the profile could not be loaded', async () => {
    server.use(http.get(apiUrl('/api/users/me'), () => new HttpResponse(null, { status: 500 })))
    renderSection()

    expect(await screen.findByText('Could not load your profile')).toBeInTheDocument()
  })

  it('shows the initials, the name, the email, the member date and the number of orders', async () => {
    renderSection()

    expect(await screen.findByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText('AC')).toBeInTheDocument()
    expect(screen.getByText('ana@mail.com')).toBeInTheDocument()
    expect(screen.getByText(formatDate(profile.createdAt))).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('writes the initials in capitals', async () => {
    server.use(
      http.get(apiUrl('/api/users/me'), () =>
        HttpResponse.json({ ...profile, user: buildUser({ firstName: 'rui', lastName: 'lopes' }) })
      )
    )
    renderSection()

    expect(await screen.findByText('RL')).toBeInTheDocument()
  })

  it('opens the profile edit with the current name', async () => {
    renderSection()

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Profile' }))

    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    expect(screen.getByLabelText('First Name')).toHaveValue('Ana')
    expect(screen.getByLabelText('Last Name')).toHaveValue('Costa')
  })

  it('opens the password change', async () => {
    renderSection()

    await userEvent.click(await screen.findByRole('button', { name: 'Change Password' }))

    expect(screen.getByRole('heading', { name: 'Change Password' })).toBeInTheDocument()
  })

  it('closes the dialog it opened', async () => {
    renderSection()
    await userEvent.click(await screen.findByRole('button', { name: 'Change Password' }))

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('heading', { name: 'Change Password' })).not.toBeInTheDocument()
  })

  describe('signing out', () => {
    it('ends the session', async () => {
      server.use(http.delete(apiUrl('/api/auth/logout'), () => new HttpResponse(null, { status: 204 })))
      renderSection()

      await userEvent.click(await screen.findByRole('button', { name: 'Sign Out' }))

      await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
    })

    it('ends the session even when the server fails', async () => {
      server.use(http.delete(apiUrl('/api/auth/logout'), () => new HttpResponse(null, { status: 500 })))
      renderSection()

      await userEvent.click(await screen.findByRole('button', { name: 'Sign Out' }))

      await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
    })

    it('blocks the button while it signs out', async () => {
      server.use(
        http.delete(apiUrl('/api/auth/logout'), async () => {
          await delay(100)

          return new HttpResponse(null, { status: 204 })
        })
      )
      renderSection()

      await userEvent.click(await screen.findByRole('button', { name: 'Sign Out' }))

      expect(screen.getByRole('button', { name: 'Sign Out' })).toBeDisabled()
      await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
    })
  })

  describe('terminating all sessions', () => {
    it('confirms and ends the session', async () => {
      server.use(http.delete(apiUrl('/api/auth/logout-all'), () => new HttpResponse(null, { status: 204 })))
      renderSection()

      await userEvent.click(await screen.findByRole('button', { name: 'Terminate All Sessions' }))

      await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
      expect(toast.success).toHaveBeenCalledWith('All sessions terminated')
    })

    it('keeps the session when the server fails', async () => {
      server.use(http.delete(apiUrl('/api/auth/logout-all'), () => new HttpResponse(null, { status: 500 })))
      renderSection()

      await userEvent.click(await screen.findByRole('button', { name: 'Terminate All Sessions' }))

      await waitFor(() => expect(screen.getByRole('button', { name: 'Terminate All Sessions' })).toBeEnabled())
      expect(useAuthStore.getState().user).not.toBeNull()
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('blocks the button while it works', async () => {
      server.use(
        http.delete(apiUrl('/api/auth/logout-all'), async () => {
          await delay(100)

          return new HttpResponse(null, { status: 204 })
        })
      )
      renderSection()

      await userEvent.click(await screen.findByRole('button', { name: 'Terminate All Sessions' }))

      expect(screen.getByRole('button', { name: 'Terminate All Sessions' })).toBeDisabled()
      await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
    })
  })
})
