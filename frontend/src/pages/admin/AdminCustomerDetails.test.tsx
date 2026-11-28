import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AdminCustomerDetails } from '@/pages/admin/AdminCustomerDetails'
import { useAuthStore } from '@/store/useAuthStore'
import type { AdminCustomerResponse } from '@/types/admin/adminCustomer'
import type { OrderSummaryResponse } from '@/types/order'
import { buildUser } from '@/test/builders'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { formatDate } from '@/utils/format'

const initialAuthState = useAuthStore.getInitialState()

const customer: AdminCustomerResponse = {
  id: 4,
  email: 'ana@mail.com',
  firstName: 'Ana',
  lastName: 'Costa',
  createdAt: '2026-01-10T10:00:00Z',
  orders: 2,
  lastOrderAt: '2026-03-10T12:00:00Z'
}

const buildOrder = (overrides: Partial<OrderSummaryResponse> = {}): OrderSummaryResponse => ({
  id: 42,
  status: 'PAID',
  createdAt: '2026-03-10T12:00:00Z',
  totalAmount: 205,
  currency: 'EUR',
  ...overrides
})

let params: Record<string, string>[]

const mockCustomer = (value: AdminCustomerResponse = customer) =>
  server.use(http.get(apiUrl('/api/admin/customers/4'), () => HttpResponse.json(value)))

const mockOrders = (content: OrderSummaryResponse[] = [buildOrder()], totalPages = 1) =>
  server.use(
    http.get(apiUrl('/api/admin/customers/4/orders'), ({ request }) => {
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

const renderPage = (entry = '/admin/customers/4') =>
  renderWithProviders(
    <Routes>
      <Route path="/admin/customers/:id" element={<AdminCustomerDetails />} />
    </Routes>,
    [entry]
  )

describe('AdminCustomerDetails', () => {
  beforeEach(() => {
    params = []
    useAuthStore.setState(initialAuthState, true)
  })

  it('shows a loading message and then the customer', async () => {
    mockCustomer()
    mockOrders()
    renderPage()

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Costa' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Customers/ })).toHaveAttribute('href', '/admin/customers')
  })

  it('says the customer could not be loaded', async () => {
    server.use(http.get(apiUrl('/api/admin/customers/4'), () => new HttpResponse(null, { status: 500 })))
    mockOrders()
    renderPage()

    expect(await screen.findByText('Could not load the customer')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: 'Orders' })).not.toBeInTheDocument()
  })

  it('shows the email, the join date, the number of orders and the last order', async () => {
    mockCustomer()
    mockOrders()
    renderPage()

    expect(await screen.findByText('ana@mail.com')).toBeInTheDocument()
    expect(screen.getByText(formatDate('2026-01-10T10:00:00Z'))).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getAllByText(formatDate('2026-03-10T12:00:00Z')).length).toBeGreaterThan(0)
  })

  it('shows a dash when the customer has never ordered', async () => {
    mockCustomer({ ...customer, orders: 0, lastOrderAt: undefined })
    mockOrders([])
    renderPage()

    expect(await screen.findByText('—')).toBeInTheDocument()
  })

  describe('orders', () => {
    it('lists the orders with their total', async () => {
      mockCustomer()
      mockOrders([buildOrder(), buildOrder({ id: 43, status: 'SHIPPED', totalAmount: 80 })])
      renderPage()

      expect(await screen.findByRole('heading', { level: 2, name: 'Orders' })).toBeInTheDocument()
      expect(await screen.findByText('#42')).toBeInTheDocument()
      expect(screen.getByText('#43')).toBeInTheDocument()
      expect(
        within((await screen.findByText('#43')).closest('tr') as HTMLElement).getByText(priceText(80))
      ).toBeInTheDocument()
    })

    it('says the customer has no orders yet', async () => {
      mockCustomer({ ...customer, orders: 0, lastOrderAt: undefined })
      mockOrders([])
      renderPage()

      expect(await screen.findByText('No orders yet')).toBeInTheDocument()
    })

    it('says the orders could not be loaded and still shows the customer', async () => {
      mockCustomer()
      server.use(http.get(apiUrl('/api/admin/customers/4/orders'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      expect(await screen.findByText('Could not load the orders')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1, name: 'Ana Costa' })).toBeInTheDocument()
    })

    it('links each order only when the user can see orders', async () => {
      useAuthStore.getState().setAuth(buildUser({ permissions: ['ORDERS_READ'] }), 'token')
      mockCustomer()
      mockOrders()
      renderPage()

      expect(await screen.findByRole('link', { name: '#42' })).toHaveAttribute('href', '/admin/orders/42')
    })

    it('shows the order number without a link when the user cannot see orders', async () => {
      useAuthStore.getState().setAuth(buildUser({ permissions: [] }), 'token')
      mockCustomer()
      mockOrders()
      renderPage()

      await screen.findByText('#42')

      expect(screen.queryByRole('link', { name: '#42' })).not.toBeInTheDocument()
    })

    it('asks for the first page and then for the next one', async () => {
      mockCustomer()
      mockOrders([buildOrder()], 2)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Next page' }))

      expect(params[0]).toMatchObject({ page: '0' })
      await waitFor(() => expect(params.at(-1)).toMatchObject({ page: '1' }))
    })
  })
})
