import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EditProfileDialog } from '@/components/dialog/EditProfileDialog'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const initialState = useAuthStore.getInitialState()

let requestBody: unknown

const renderDialog = () => {
  const onClose = vi.fn()

  renderWithProviders(<EditProfileDialog initialFirstName="Ana" initialLastName="Costa" onClose={onClose} />)

  return onClose
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

describe('EditProfileDialog', () => {
  beforeEach(() => {
    requestBody = undefined
    localStorage.clear()
    useAuthStore.setState(initialState, true)
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    server.use(
      http.patch(apiUrl('/api/users/me'), async ({ request }) => {
        requestBody = await request.json()

        return HttpResponse.json(buildUser({ firstName: 'Rui', lastName: 'Silva' }))
      })
    )
  })

  it('starts with the current name filled in and says the email cannot change', () => {
    renderDialog()

    expect(screen.getByLabelText('First Name')).toHaveValue('Ana')
    expect(screen.getByLabelText('Last Name')).toHaveValue('Costa')
    expect(screen.getByText('Email cannot be changed')).toBeInTheDocument()
  })

  it('asks for both names and sends nothing when they are empty', async () => {
    renderDialog()
    await userEvent.clear(screen.getByLabelText('First Name'))
    await userEvent.clear(screen.getByLabelText('Last Name'))

    await save()

    expect(await screen.findByText('First name is required')).toBeInTheDocument()
    expect(screen.getByText('Last name is required')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('treats a name made only of spaces as empty', async () => {
    renderDialog()
    await userEvent.clear(screen.getByLabelText('First Name'))
    await userEvent.type(screen.getByLabelText('First Name'), '   ')

    await save()

    expect(await screen.findByText('First name is required')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('rejects a name longer than 100 characters', async () => {
    renderDialog()
    await userEvent.clear(screen.getByLabelText('Last Name'))
    await userEvent.type(screen.getByLabelText('Last Name'), 'a'.repeat(101))

    await save()

    expect(await screen.findByText('Last name must be at most 100 characters')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('sends the names trimmed, updates the user, confirms and closes', async () => {
    useAuthStore.getState().setAuth(buildUser(), 'token')
    const onClose = renderDialog()
    await userEvent.clear(screen.getByLabelText('First Name'))
    await userEvent.type(screen.getByLabelText('First Name'), '  Rui  ')
    await userEvent.clear(screen.getByLabelText('Last Name'))
    await userEvent.type(screen.getByLabelText('Last Name'), 'Silva')

    await save()

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(requestBody).toEqual({ firstName: 'Rui', lastName: 'Silva' })
    expect(useAuthStore.getState().user?.firstName).toBe('Rui')
    expect(toast.success).toHaveBeenCalledWith('Profile updated')
  })

  it('shows the server message and stays open when saving fails', async () => {
    server.use(
      http.patch(apiUrl('/api/users/me'), () =>
        HttpResponse.json({ message: 'Demo users cannot edit' }, { status: 403 })
      )
    )
    const onClose = renderDialog()

    await save()

    expect(await screen.findByText('Demo users cannot edit')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
