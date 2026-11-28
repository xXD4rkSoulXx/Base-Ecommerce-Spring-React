import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminAssignRoleDialog } from '@/components/dialog/admin/AdminAssignRoleDialog'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { AdminTeamMemberResponse } from '@/types/admin/adminTeam'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const member: AdminTeamMemberResponse = {
  id: 2,
  email: 'rui@mail.com',
  firstName: 'Rui',
  lastName: 'Silva',
  role: 'SUPPORT',
  createdAt: '2026-03-10T12:00:00Z'
}

let requestBody: unknown

const respondWith = (role: AdminTeamMemberResponse['role']) =>
  server.use(
    http.put(apiUrl('/api/admin/team/role'), async ({ request }) => {
      requestBody = await request.json()
      const body = requestBody as { email: string }

      return HttpResponse.json({ ...member, email: body.email, role })
    })
  )

const renderDialog = (target: AdminTeamMemberResponse | null) => {
  const onClose = vi.fn()

  renderWithProviders(<AdminAssignRoleDialog member={target} onClose={onClose} />)

  return onClose
}

const role = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })

describe('AdminAssignRoleDialog', () => {
  beforeEach(() => {
    requestBody = undefined
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
  })

  describe('adding a team member', () => {
    it('asks for an email and offers every role except customer', () => {
      renderDialog(null)

      expect(screen.getByRole('heading', { name: 'Add Team Member' })).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toBeInTheDocument()
      expect(role('ADMIN')).toBeInTheDocument()
      expect(role('SUPPORT')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^CUSTOMER/ })).not.toBeInTheDocument()
    })

    it('asks for an email and sends nothing when it is empty', async () => {
      renderDialog(null)

      await userEvent.click(screen.getByRole('button', { name: 'Promote' }))

      expect(await screen.findByText('Email is required')).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it('rejects an invalid email', async () => {
      renderDialog(null)
      await userEvent.type(screen.getByLabelText('Email'), 'not-an-email')

      await userEvent.click(screen.getByRole('button', { name: 'Promote' }))

      expect(await screen.findByText('Invalid email format')).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it('promotes the user to the chosen role, confirms and closes', async () => {
      respondWith('FULFILLMENT')
      const onClose = renderDialog(null)
      await userEvent.type(screen.getByLabelText('Email'), 'new@mail.com')
      await userEvent.click(role('FULFILLMENT'))

      await userEvent.click(screen.getByRole('button', { name: 'Promote' }))

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(requestBody).toEqual({ email: 'new@mail.com', role: 'FULFILLMENT' })
      expect(toast.success).toHaveBeenCalledWith('new@mail.com is now FULFILLMENT')
    })
  })

  describe('changing a role', () => {
    it('shows the member, hides the email field and marks the current role', () => {
      renderDialog(member)

      expect(screen.getByRole('heading', { name: 'Change Role' })).toBeInTheDocument()
      expect(screen.getByText('Rui Silva · rui@mail.com')).toBeInTheDocument()
      expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
      expect(role('SUPPORT')).toHaveTextContent('Current')
    })

    it('offers to remove the member from the team', () => {
      renderDialog(member)

      expect(role('CUSTOMER')).toHaveTextContent('Remove from the team')
    })

    it('asks for a different role when the current one is kept', async () => {
      renderDialog(member)

      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

      expect(await screen.findByText('Select a different role')).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it('changes the role of the member, confirms and closes', async () => {
      respondWith('MANAGER')
      const onClose = renderDialog(member)
      await userEvent.click(role('MANAGER'))

      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(requestBody).toEqual({ email: 'rui@mail.com', role: 'MANAGER' })
      expect(toast.success).toHaveBeenCalledWith('rui@mail.com is now MANAGER')
    })

    it('says the member was removed when the new role is customer', async () => {
      respondWith('CUSTOMER')
      const onClose = renderDialog(member)
      await userEvent.click(role('CUSTOMER'))

      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(toast.success).toHaveBeenCalledWith('rui@mail.com removed from the team')
    })
  })

  it('shows the server message and stays open when it fails', async () => {
    server.use(
      http.put(apiUrl('/api/admin/team/role'), () =>
        HttpResponse.json({ message: 'You cannot change your own role' }, { status: 409 })
      )
    )
    const onClose = renderDialog(member)
    await userEvent.click(role('MANAGER'))

    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(await screen.findByText('You cannot change your own role')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderDialog(member)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
