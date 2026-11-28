import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminReturns } from '@/pages/admin/AdminReturns'
import { useAuthStore } from '@/store/useAuthStore'
import type { AdminReturnResponse } from '@/types/admin/adminReturn'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const initialAuthState = useAuthStore.getInitialState()

const buildReturn = (overrides: Partial<AdminReturnResponse> = {}): AdminReturnResponse => ({
  id: 3,
  orderId: 42,
  customerEmail: 'ana@mail.com',
  address: {
    recipientName: 'Ana Costa',
    addressLine1: 'Rua A 1',
    city: 'Lisboa',
    postalCode: '1000-001',
    country: 'PT',
    phone: '+351900000000'
  },
  status: 'REQUESTED',
  reason: 'DOES_NOT_FIT',
  createdAt: '2026-03-10T12:00:00Z',
  items: [{ ref: 'REF-1', productName: 'Rain Jacket', color: 'BLACK', size: 'M', quantity: 2 }],
  ...overrides
})

const buildPage = (content: AdminReturnResponse[], totalPages = 1) => ({
  content,
  page: 0,
  size: 10,
  totalElements: content.length,
  totalPages,
  first: true,
  last: totalPages <= 1
})

let params: Record<string, string>[]
let posts: { path: string; body: unknown }[]

const mockList = (content: AdminReturnResponse[], totalPages = 1) =>
  server.use(
    http.get(apiUrl('/api/admin/returns'), ({ request }) => {
      params.push(Object.fromEntries(new URL(request.url).searchParams))

      return HttpResponse.json(buildPage(content, totalPages))
    })
  )

const mockPost = (path: string, response: object | number = buildReturn()) =>
  server.use(
    http.post(apiUrl(path), async ({ request }) => {
      posts.push({ path: new URL(request.url).pathname, body: await request.json().catch(() => undefined) })

      return typeof response === 'number' ? new HttpResponse(null, { status: response }) : HttpResponse.json(response)
    })
  )

const signIn = (permissions: ReturnType<typeof buildUser>['permissions'] = ['RETURNS_WRITE']) =>
  useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

const renderPage = (entry = '/admin/returns') => renderWithProviders(<AdminReturns />, [entry])

describe('AdminReturns', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    params = []
    posts = []
    useAuthStore.setState(initialAuthState, true)
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
  })

  describe('listing', () => {
    it('shows a loading message and then the returns with their count', async () => {
      mockList([buildReturn(), buildReturn({ id: 4 })])
      renderPage()

      expect(screen.getByText('Loading...')).toBeInTheDocument()
      expect(await screen.findByRole('heading', { level: 1, name: 'Returns (2)' })).toBeInTheDocument()
      expect(screen.getAllByRole('link', { name: 'Order #42' })).toHaveLength(2)
    })

    it('says the returns could not be loaded', async () => {
      server.use(http.get(apiUrl('/api/admin/returns'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      expect(await screen.findByText('Could not load the returns')).toBeInTheDocument()
    })

    it('says nothing is waiting for action on the default filter', async () => {
      mockList([])
      renderPage()

      expect(await screen.findByText('Nothing waiting for action')).toBeInTheDocument()
    })

    it('says no returns were found on another filter', async () => {
      mockList([])
      renderPage('/admin/returns?status=ALL')

      expect(await screen.findByText('No returns found')).toBeInTheDocument()
    })

    it('shows the page controls when there is more than one page', async () => {
      mockList([buildReturn()], 2)
      renderPage()

      expect(await screen.findByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
    })

    it('asks for the next page', async () => {
      mockList([buildReturn()], 2)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Next page' }))

      await waitFor(() => expect(params.at(-1)).toMatchObject({ page: '1' }))
    })
  })

  describe('filters', () => {
    it('asks for what is waiting for action by default', async () => {
      mockList([buildReturn()])
      renderPage()

      await screen.findByText('Order #42')

      expect(params[0]).toMatchObject({ pending: 'true', page: '0' })
      expect(params[0]).not.toHaveProperty('status')
    })

    it('asks for one status', async () => {
      mockList([buildReturn({ status: 'APPROVED' })])
      renderPage('/admin/returns?status=APPROVED')

      await screen.findByText('Order #42')

      expect(params[0]).toMatchObject({ pending: 'false', status: 'APPROVED' })
    })

    it('asks for every return', async () => {
      mockList([buildReturn()])
      renderPage('/admin/returns?status=ALL')

      await screen.findByText('Order #42')

      expect(params[0]).toMatchObject({ pending: 'false' })
      expect(params[0]).not.toHaveProperty('status')
    })

    it('changes the filter when a status is chosen', async () => {
      mockList([buildReturn()])
      renderPage()
      await screen.findByText('Order #42')

      await userEvent.click(screen.getByRole('button', { name: 'Received' }))

      await waitFor(() => expect(params.at(-1)).toMatchObject({ status: 'RECEIVED' }))
    })
  })

  describe('without permission to edit', () => {
    it('offers no action', async () => {
      signIn([])
      mockList([buildReturn()])
      renderPage()

      await screen.findByText('Order #42')

      expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument()
    })
  })

  describe('approving', () => {
    it('approves the return and tells the user', async () => {
      signIn()
      mockList([buildReturn()])
      mockPost('/api/admin/returns/3/approve')
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Approve' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Return #3 approved'))
      expect(posts).toContainEqual({ path: '/api/admin/returns/3/approve', body: undefined })
    })

    it('shows the message the server sends when it refuses', async () => {
      signIn()
      mockList([buildReturn()])
      server.use(
        http.post(apiUrl('/api/admin/returns/3/approve'), () =>
          HttpResponse.json({ message: 'Return already handled' }, { status: 409 })
        )
      )
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Approve' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Return already handled')
    })

    it('shows a default message when the server sends none', async () => {
      signIn()
      mockList([buildReturn()])
      mockPost('/api/admin/returns/3/approve', 500)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Approve' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not approve the return')
    })
  })

  describe('receiving', () => {
    it('marks the return as received and tells the user', async () => {
      signIn()
      mockList([buildReturn({ status: 'APPROVED' })])
      mockPost('/api/admin/returns/3/receive')
      renderPage('/admin/returns?status=APPROVED')

      await userEvent.click(await screen.findByRole('button', { name: 'Mark as received' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Return #3 marked as received'))
    })

    it('shows a default message when it fails', async () => {
      signIn()
      mockList([buildReturn({ status: 'APPROVED' })])
      mockPost('/api/admin/returns/3/receive', 500)
      renderPage('/admin/returns?status=APPROVED')

      await userEvent.click(await screen.findByRole('button', { name: 'Mark as received' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not mark the return as received')
    })
  })

  describe('refunding', () => {
    it('refunds the return and tells the user', async () => {
      signIn()
      mockList([buildReturn({ status: 'RECEIVED' })])
      mockPost('/api/admin/returns/3/refund', buildReturn({ status: 'REFUNDED' }))
      renderPage('/admin/returns?status=RECEIVED')

      await userEvent.click(await screen.findByRole('button', { name: 'Issue refund' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Return #3 refunded'))
    })

    it('warns when the payment provider did not complete the refund', async () => {
      signIn()
      mockList([buildReturn({ status: 'RECEIVED' })])
      mockPost('/api/admin/returns/3/refund', buildReturn({ status: 'RECEIVED' }))
      renderPage('/admin/returns?status=RECEIVED')

      await userEvent.click(await screen.findByRole('button', { name: 'Issue refund' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'The refund could not be processed. The return is still received, try again.'
      )
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('shows a default message when the request fails', async () => {
      signIn()
      mockList([buildReturn({ status: 'RECEIVED' })])
      mockPost('/api/admin/returns/3/refund', 500)
      renderPage('/admin/returns?status=RECEIVED')

      await userEvent.click(await screen.findByRole('button', { name: 'Issue refund' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not refund the return')
    })
  })

  describe('rejecting', () => {
    const openDialog = async () => {
      await userEvent.click(await screen.findByRole('button', { name: 'Reject' }))
    }

    it('opens the dialog for the chosen return', async () => {
      signIn()
      mockList([buildReturn()])
      renderPage()

      await openDialog()

      expect(screen.getByRole('heading', { name: 'Return #3' })).toBeInTheDocument()
    })

    it('rejects with the reason and closes the dialog', async () => {
      signIn()
      mockList([buildReturn()])
      mockPost('/api/admin/returns/3/reject')
      renderPage()

      await openDialog()
      await userEvent.type(screen.getByLabelText('Reason'), 'Item was worn')
      await userEvent.click(screen.getByRole('button', { name: 'Reject return' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Return #3 rejected'))
      expect(posts).toContainEqual({ path: '/api/admin/returns/3/reject', body: { reason: 'Item was worn' } })
      await waitFor(() => expect(screen.queryByRole('heading', { name: 'Return #3' })).not.toBeInTheDocument())
    })

    it('asks for a reason and sends nothing without one', async () => {
      signIn()
      mockList([buildReturn()])
      mockPost('/api/admin/returns/3/reject')
      renderPage()

      await openDialog()
      await userEvent.click(screen.getByRole('button', { name: 'Reject return' }))

      expect(await screen.findByText('Reason is required')).toBeInTheDocument()
      expect(posts).toEqual([])
    })

    it('closes without rejecting', async () => {
      signIn()
      mockList([buildReturn()])
      renderPage()

      await openDialog()
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(screen.queryByRole('heading', { name: 'Return #3' })).not.toBeInTheDocument()
    })
  })
})
