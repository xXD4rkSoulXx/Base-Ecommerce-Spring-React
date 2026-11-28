import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminDiscounts } from '@/pages/admin/AdminDiscounts'
import { useAuthStore } from '@/store/useAuthStore'
import type { AdminDiscountCodeResponse } from '@/types/admin/adminDiscountCode'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const initialAuthState = useAuthStore.getInitialState()

const buildCode = (overrides: Partial<AdminDiscountCodeResponse> = {}): AdminDiscountCodeResponse => ({
  id: 1,
  code: 'SAVE20',
  discountPercentage: 20,
  active: true,
  orders: 3,
  createdAt: '2026-03-10T12:00:00Z',
  ...overrides
})

const codes = [buildCode(), buildCode({ id: 2, code: 'OLD10', discountPercentage: 10, active: false, orders: 0 })]

interface Call {
  method: string
  path: string
  body: unknown
}

let params: Record<string, string>[]
let calls: Call[]

const mockList = (content: AdminDiscountCodeResponse[] = codes, totalPages = 1) =>
  server.use(
    http.get(apiUrl('/api/admin/discount-codes'), ({ request }) => {
      params.push(Object.fromEntries(new URL(request.url).searchParams))

      return HttpResponse.json({
        content,
        page: 0,
        size: 10,
        totalElements: content.length,
        totalPages,
        first: true,
        last: totalPages <= 1
      })
    })
  )

const mockWrite = (method: 'post' | 'put', path: string, status = 204, body?: object) =>
  server.use(
    http[method](apiUrl(path), async ({ request }) => {
      calls.push({
        method: request.method,
        path: new URL(request.url).pathname,
        body: await request.json().catch(() => undefined)
      })

      return body ? HttpResponse.json(body, { status }) : new HttpResponse(null, { status })
    })
  )

const signIn = (permissions: ReturnType<typeof buildUser>['permissions'] = ['DISCOUNTS_WRITE']) =>
  useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

const renderPage = (entry = '/admin/discounts') => renderWithProviders(<AdminDiscounts />, [entry])

const rowOf = async (code: string) => within((await screen.findByText(code)).closest('tr') as HTMLElement)

describe('AdminDiscounts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    params = []
    calls = []
    useAuthStore.setState(initialAuthState, true)
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
  })

  describe('listing', () => {
    it('shows a loading message and then the codes with their count', async () => {
      mockList()
      renderPage()

      expect(screen.getByText('Loading...')).toBeInTheDocument()
      expect(await screen.findByRole('heading', { level: 1, name: 'Discounts (2)' })).toBeInTheDocument()

      const save = await rowOf('SAVE20')

      expect(save.getByText('-20%')).toBeInTheDocument()
      expect(save.getByText('Active')).toBeInTheDocument()
      expect((await rowOf('OLD10')).getByText('Inactive')).toBeInTheDocument()
    })

    it('says the codes could not be loaded', async () => {
      server.use(http.get(apiUrl('/api/admin/discount-codes'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      expect(await screen.findByText('Could not load the discount codes')).toBeInTheDocument()
    })

    it('says no codes were found', async () => {
      mockList([])
      renderPage()

      expect(await screen.findByText('No discount codes found')).toBeInTheDocument()
    })

    it('asks for the first page without filters by default', async () => {
      mockList()
      renderPage()

      await screen.findByText('SAVE20')

      expect(params[0]).toMatchObject({ page: '0' })
      expect(params[0]).not.toHaveProperty('q')
      expect(params[0]).not.toHaveProperty('active')
    })

    it('asks for the search and the status in the address', async () => {
      mockList()
      renderPage('/admin/discounts?q=SAVE&active=true')

      await screen.findByText('SAVE20')

      expect(params[0]).toMatchObject({ q: 'SAVE', active: 'true' })
    })

    it('asks for the next page', async () => {
      mockList(codes, 2)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Next page' }))

      await waitFor(() => expect(params.at(-1)).toMatchObject({ page: '1' }))
    })
  })

  describe('without permission to edit', () => {
    it('offers no action', async () => {
      signIn([])
      mockList()
      renderPage()

      await screen.findByText('SAVE20')

      expect(screen.queryByRole('button', { name: 'New code' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument()
    })
  })

  describe('activating and deactivating', () => {
    it('deactivates an active code and tells the user', async () => {
      signIn()
      mockList()
      mockWrite('post', '/api/admin/discount-codes/1/deactivate')
      renderPage()

      await userEvent.click((await rowOf('SAVE20')).getByRole('button', { name: 'Deactivate' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Code deactivated'))
      expect(calls).toContainEqual({ method: 'POST', path: '/api/admin/discount-codes/1/deactivate', body: undefined })
    })

    it('activates an inactive code and tells the user', async () => {
      signIn()
      mockList()
      mockWrite('post', '/api/admin/discount-codes/2/activate')
      renderPage()

      await userEvent.click((await rowOf('OLD10')).getByRole('button', { name: 'Activate' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Code activated'))
    })

    it('shows the message the server sends when it refuses', async () => {
      signIn()
      mockList()
      mockWrite('post', '/api/admin/discount-codes/1/deactivate', 409, { message: 'Code is in use' })
      renderPage()

      await userEvent.click((await rowOf('SAVE20')).getByRole('button', { name: 'Deactivate' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Code is in use')
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('shows a default message when the server sends none', async () => {
      signIn()
      mockList()
      mockWrite('post', '/api/admin/discount-codes/1/deactivate', 500)
      renderPage()

      await userEvent.click((await rowOf('SAVE20')).getByRole('button', { name: 'Deactivate' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not update the code')
    })
  })

  describe('creating', () => {
    it('creates a code with the code in capitals and closes the dialog', async () => {
      signIn()
      mockList()
      mockWrite('post', '/api/admin/discount-codes', 201, buildCode({ id: 3, code: 'NEW15', discountPercentage: 15 }))
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'New code' }))
      await userEvent.type(screen.getByLabelText('Code'), 'new15')
      await userEvent.type(screen.getByLabelText('Discount (%)'), '15')
      await userEvent.click(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Code created'))
      expect(calls).toContainEqual({
        method: 'POST',
        path: '/api/admin/discount-codes',
        body: { code: 'NEW15', discountPercentage: 15 }
      })
      await waitFor(() => expect(screen.queryByRole('heading', { name: 'New code' })).not.toBeInTheDocument())
    })

    it('rejects an invalid code and sends nothing', async () => {
      signIn()
      mockList()
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'New code' }))
      await userEvent.type(screen.getByLabelText('Code'), 'a!')
      await userEvent.click(screen.getByRole('button', { name: 'Save' }))

      expect(await screen.findByText('Code must have 3 to 20 characters: letters, numbers, - or _')).toBeInTheDocument()
      expect(calls).toEqual([])
    })

    it('closes the dialog without saving', async () => {
      signIn()
      mockList()
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'New code' }))
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(screen.queryByRole('heading', { name: 'New code' })).not.toBeInTheDocument()
    })
  })

  describe('editing', () => {
    it('opens the dialog with the current discount', async () => {
      signIn()
      mockList()
      renderPage()

      await userEvent.click((await rowOf('SAVE20')).getByRole('button', { name: 'Edit' }))

      expect(screen.getByRole('heading', { name: 'Edit code' })).toBeInTheDocument()
      expect(screen.getByLabelText('Discount (%)')).toHaveValue(20)
    })

    it('changes the discount and closes the dialog', async () => {
      signIn()
      mockList()
      mockWrite('put', '/api/admin/discount-codes/1', 200, buildCode({ discountPercentage: 30 }))
      renderPage()

      await userEvent.click((await rowOf('SAVE20')).getByRole('button', { name: 'Edit' }))
      await userEvent.clear(screen.getByLabelText('Discount (%)'))
      await userEvent.type(screen.getByLabelText('Discount (%)'), '30')
      await userEvent.click(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Code updated'))
      expect(calls).toContainEqual({
        method: 'PUT',
        path: '/api/admin/discount-codes/1',
        body: { discountPercentage: 30 }
      })
    })
  })
})
