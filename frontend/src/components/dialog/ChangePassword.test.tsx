import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChangePasswordDialog } from '@/components/dialog/ChangePasswordDialog'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))
vi.mock('@/demo/startDemo', () => ({ stopDemo: vi.fn() }))

const initialState = useAuthStore.getInitialState()

let requestBody: unknown

const renderDialog = () => {
  const onClose = vi.fn()

  renderWithProviders(<ChangePasswordDialog onClose={onClose} />)

  return onClose
}

const fill = async (current: string, next: string, confirm: string) => {
  await userEvent.type(screen.getByLabelText('Current Password'), current)
  await userEvent.type(screen.getByLabelText('New Password'), next)
  await userEvent.type(screen.getByLabelText('Confirm New Password'), confirm)
}

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Update' }))

describe('ChangePasswordDialog', () => {
  beforeEach(() => {
    requestBody = undefined
    localStorage.clear()
    useAuthStore.setState(initialState, true)
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    server.use(
      http.put(apiUrl('/api/auth/password'), async ({ request }) => {
        requestBody = await request.json()

        return new HttpResponse(null, { status: 204 })
      })
    )
  })

  it('shows the three password fields and warns that all devices are signed out', () => {
    renderDialog()

    expect(screen.getByLabelText('Current Password')).toBeInTheDocument()
    expect(screen.getByLabelText('New Password')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument()
    expect(screen.getByText('You will be signed out of all devices')).toBeInTheDocument()
  })

  it('asks for every field and sends nothing when the form is empty', async () => {
    renderDialog()

    await submit()

    expect(await screen.findByText('Current password is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(screen.getByText('Please confirm your new password')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('rejects a new password that is too short', async () => {
    renderDialog()
    await fill('OldPass123', 'Ab1', 'Ab1')

    await submit()

    expect(await screen.findByText('Password must be between 8 and 72 characters long')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('rejects a new password without uppercase, lowercase and a number', async () => {
    renderDialog()
    await fill('OldPass123', 'alllowercase', 'alllowercase')

    await submit()

    expect(await screen.findByText('Password must contain uppercase, lowercase and number')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('rejects a confirmation that does not match', async () => {
    renderDialog()
    await fill('OldPass123', 'NewPass123', 'Different123')

    await submit()

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('rejects a new password equal to the current one', async () => {
    renderDialog()
    await fill('SamePass123', 'SamePass123', 'SamePass123')

    await submit()

    expect(await screen.findByText('New password must be different from the current password')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('sends only the current and the new password, then signs the user out', async () => {
    useAuthStore.getState().setAuth(buildUser(), 'token')
    renderDialog()
    await fill('OldPass123', 'NewPass123', 'NewPass123')

    await submit()

    await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
    expect(requestBody).toEqual({ currentPassword: 'OldPass123', newPassword: 'NewPass123' })
    expect(toast.success).toHaveBeenCalledWith('Password updated. Please sign in again.')
  })

  it('shows the server message when the current password is wrong', async () => {
    server.use(
      http.put(apiUrl('/api/auth/password'), () =>
        HttpResponse.json({ message: 'Current password is incorrect' }, { status: 400 })
      )
    )
    useAuthStore.getState().setAuth(buildUser(), 'token')
    renderDialog()
    await fill('WrongPass123', 'NewPass123', 'NewPass123')

    await submit()

    expect(await screen.findByText('Current password is incorrect')).toBeInTheDocument()
    expect(useAuthStore.getState().user).not.toBeNull()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
