import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminTeam } from '@/pages/admin/AdminTeam'
import { useAuthStore } from '@/store/useAuthStore'
import type { AdminTeamMemberResponse } from '@/types/admin/adminTeam'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const initialAuthState = useAuthStore.getInitialState()

const buildMember = (overrides: Partial<AdminTeamMemberResponse> = {}): AdminTeamMemberResponse => ({
  id: 1,
  firstName: 'Ana',
  lastName: 'Costa',
  email: 'ana@mail.com',
  role: 'ADMIN',
  createdAt: '2026-01-10T10:00:00Z',
  ...overrides
})

const team = [
  buildMember(),
  buildMember({ id: 2, firstName: 'Rui', lastName: 'Lopes', email: 'rui@mail.com', role: 'SUPPORT' })
]

const mockTeam = (members: AdminTeamMemberResponse[] = team) =>
  server.use(http.get(apiUrl('/api/admin/team'), () => HttpResponse.json(members)))

const signIn = (permissions: ReturnType<typeof buildUser>['permissions'] = ['TEAM_WRITE']) =>
  useAuthStore.getState().setAuth(buildUser({ email: 'ana@mail.com', permissions }), 'token')

const renderPage = () => renderWithProviders(<AdminTeam />)

describe('AdminTeam', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState(initialAuthState, true)
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
  })

  it('shows a loading message and then the team with its count', async () => {
    mockTeam()
    renderPage()

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Team (2)' })).toBeInTheDocument()
    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText('rui@mail.com')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Joined' })).toBeInTheDocument()
  })

  it('says the team could not be loaded', async () => {
    server.use(http.get(apiUrl('/api/admin/team'), () => new HttpResponse(null, { status: 500 })))
    renderPage()

    expect(await screen.findByText('Could not load the team')).toBeInTheDocument()
  })

  it('says there are no members', async () => {
    mockTeam([])
    renderPage()

    expect(await screen.findByText('No team members')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Team (0)' })).toBeInTheDocument()
  })

  describe('with permission to edit', () => {
    it('marks the current user and offers the role change only for the others', async () => {
      signIn()
      mockTeam()
      renderPage()

      const ana = (await screen.findByText('Ana Costa')).closest('tr') as HTMLElement
      const rui = screen.getByText('Rui Lopes').closest('tr') as HTMLElement

      expect(within(ana).getByText('You')).toBeInTheDocument()
      expect(within(ana).queryByRole('button', { name: 'Role' })).not.toBeInTheDocument()
      expect(within(rui).getByRole('button', { name: 'Role' })).toBeInTheDocument()
    })

    it('opens the role change for the chosen member and closes it', async () => {
      signIn()
      mockTeam()
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Role' }))

      expect(screen.getByRole('heading', { name: 'Change Role' })).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(screen.queryByRole('heading', { name: 'Change Role' })).not.toBeInTheDocument()
    })

    it('opens the dialog to add a member', async () => {
      signIn()
      mockTeam()
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Add Team Member' }))

      expect(screen.getByRole('heading', { name: 'Add Team Member' })).toBeInTheDocument()
    })

    it('promotes a customer by email and closes the dialog', async () => {
      signIn()
      mockTeam()
      let body: unknown
      server.use(
        http.put(apiUrl('/api/admin/team/role'), async ({ request }) => {
          body = await request.json()

          return HttpResponse.json(buildMember({ id: 3, email: 'eva@mail.com', role: 'SUPPORT' }))
        })
      )
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Add Team Member' }))
      await userEvent.type(screen.getByLabelText('Email'), 'eva@mail.com')
      await userEvent.click(screen.getByRole('button', { name: 'Promote' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('eva@mail.com is now SUPPORT'))
      expect(body).toEqual({ email: 'eva@mail.com', role: 'SUPPORT' })
      await waitFor(() => expect(screen.queryByRole('heading', { name: 'Add Team Member' })).not.toBeInTheDocument())
    })
  })

  describe('without permission to edit', () => {
    it('offers neither the add button nor the role change', async () => {
      signIn([])
      mockTeam()
      renderPage()

      await screen.findByText('Ana Costa')

      expect(screen.queryByRole('button', { name: 'Add Team Member' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Role' })).not.toBeInTheDocument()
    })
  })
})
