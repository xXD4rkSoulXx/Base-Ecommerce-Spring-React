import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse, type JsonBodyType } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DASHBOARD_PERIODS, DEFAULT_DASHBOARD_PERIOD } from '@/constants'
import { AdminDashboard } from '@/pages/admin/AdminDashboard'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('@/components/chart/admin/AdminDashboardSalesChart', () => ({
  AdminDashboardSalesChart: () => <p>Sales chart</p>
}))
vi.mock('@/components/chart/admin/AdminDashboardBarChart', () => ({
  AdminDashboardBarChart: () => <p>Bar chart</p>
}))

type Permission = ReturnType<typeof buildUser>['permissions'][number]

const initialAuthState = useAuthStore.getInitialState()

const PAYLOADS: Record<string, unknown> = {
  summary: {
    netRevenue: 0,
    previousNetRevenue: 0,
    refunded: 0,
    previousRefunded: 0,
    orders: 0,
    previousOrders: 0,
    averageOrderValue: 0,
    previousAverageOrderValue: 0
  },
  sales: [],
  'orders-by-status': [],
  'sales-by-category': [{ category: 'JACKETS', unitsSold: 4 }],
  'recent-orders': [],
  'top-products': [],
  'top-discount-codes': [],
  'pending-orders': { count: 3 },
  'pending-returns': { count: 0 },
  'low-stock': { count: 0 },
  'returns-to-handle': [],
  'lowest-stock': [],
  customers: { newCustomers: 0, previousNewCustomers: 0 },
  reviews: { newReviews: 0, previousNewReviews: 0, averageRating: null, previousAverageRating: null },
  'recent-activity': []
}

const ALL_ENDPOINTS = Object.keys(PAYLOADS)

interface Group {
  permission: Permission
  labels: string[]
  endpoints: string[]
}

const GROUPS: Group[] = [
  {
    permission: 'ORDERS_READ',
    labels: [
      'Orders to handle',
      'Net revenue',
      'Refunded',
      'Orders',
      'Average order',
      'Sales and refunds per day',
      'Orders by status',
      'Units sold by category',
      'Latest orders'
    ],
    endpoints: ['summary', 'sales', 'orders-by-status', 'sales-by-category', 'recent-orders', 'pending-orders']
  },
  {
    permission: 'RETURNS_READ',
    labels: ['Pending returns', 'Returns to handle'],
    endpoints: ['pending-returns', 'returns-to-handle']
  },
  {
    permission: 'STOCK_READ',
    labels: ['Low stock variants', 'Lowest stock'],
    endpoints: ['low-stock', 'lowest-stock']
  },
  { permission: 'PRODUCTS_READ', labels: ['Top products (units sold)'], endpoints: ['top-products'] },
  { permission: 'DISCOUNTS_READ', labels: ['Most used discount codes'], endpoints: ['top-discount-codes'] },
  { permission: 'CUSTOMERS_READ', labels: ['New customers'], endpoints: ['customers'] },
  { permission: 'REVIEWS_READ', labels: ['New reviews', 'Average rating'], endpoints: ['reviews'] },
  { permission: 'AUDIT_READ', labels: ['Recent activity'], endpoints: ['recent-activity'] }
]

const ALL_LABELS = GROUPS.flatMap((group) => group.labels)

let requests: { endpoint: string; days: string | null }[]

const mockDashboard = (failing: string[] = []) =>
  server.use(
    http.get(apiUrl('/api/admin/dashboard/:endpoint'), ({ params, request }) => {
      const endpoint = String(params.endpoint)

      requests.push({ endpoint, days: new URL(request.url).searchParams.get('days') })

      return failing.includes(endpoint)
        ? new HttpResponse(null, { status: 500 })
        : HttpResponse.json(PAYLOADS[endpoint] as JsonBodyType)
    })
  )

const signIn = (permissions: Permission[]) => useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

const renderPage = (entry = '/admin') => renderWithProviders(<AdminDashboard />, [entry])

const requestedEndpoints = () => [...new Set(requests.map((request) => request.endpoint))].sort()

const expectShown = (labels: string[]) => labels.forEach((label) => expect(screen.getByText(label)).toBeInTheDocument())

const expectHidden = (labels: string[]) =>
  labels.forEach((label) => expect(screen.queryByText(label)).not.toBeInTheDocument())

describe('AdminDashboard', () => {
  beforeEach(() => {
    requests = []
    useAuthStore.setState(initialAuthState, true)
  })

  it('shows only the title and asks for nothing without permissions', async () => {
    signIn([])
    mockDashboard()
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()

    await new Promise((resolve) => setTimeout(resolve, 50))

    expectHidden(ALL_LABELS)
    expect(requests).toEqual([])
  })

  it.each(GROUPS)('with only $permission it shows its blocks and asks only for its data', async (group) => {
    signIn([group.permission])
    mockDashboard()
    renderPage()

    await waitFor(() => expect(requestedEndpoints()).toEqual([...group.endpoints].sort()))

    expectShown(group.labels)
    expectHidden(ALL_LABELS.filter((label) => !group.labels.includes(label)))
  })

  it('with every permission it shows every block and asks for all the data', async () => {
    signIn(GROUPS.map((group) => group.permission))
    mockDashboard()
    renderPage()

    await waitFor(() => expect(requestedEndpoints()).toEqual([...ALL_ENDPOINTS].sort()))

    expectShown(ALL_LABELS)
  })

  describe('with orders', () => {
    it('shows the orders to handle with the count and a link to them', async () => {
      signIn(['ORDERS_READ'])
      mockDashboard()
      renderPage()

      const card = await screen.findByRole('link', { name: /Orders to handle/ })

      await waitFor(() => expect(card).toHaveTextContent('3'))
      expect(card).toHaveAttribute('href', '/admin/orders?status=TODO')
    })

    it('draws the sales chart and the two bar charts', async () => {
      signIn(['ORDERS_READ'])
      mockDashboard()
      renderPage()

      expect(await screen.findByText('Sales chart')).toBeInTheDocument()
      await waitFor(() => expect(screen.getAllByText('Bar chart')).toHaveLength(2))
    })

    it('says there were no sales instead of drawing the category chart when nothing was sold', async () => {
      signIn(['ORDERS_READ'])
      mockDashboard()
      server.use(http.get(apiUrl('/api/admin/dashboard/sales-by-category'), () => HttpResponse.json([])))
      renderPage()

      expect(await screen.findByText('No sales in this period')).toBeInTheDocument()
      await waitFor(() => expect(screen.getAllByText('Bar chart')).toHaveLength(1))
    })
  })

  describe('period', () => {
    it('uses the default period when none is chosen', async () => {
      signIn(['ORDERS_READ'])
      mockDashboard()
      renderPage()

      await waitFor(() => expect(requests.find((request) => request.endpoint === 'summary')).toBeDefined())

      expect(requests.find((request) => request.endpoint === 'summary')?.days).toBe(String(DEFAULT_DASHBOARD_PERIOD))
    })

    it('uses the period in the address when it is one of the allowed ones', async () => {
      const period = DASHBOARD_PERIODS.find((value) => value !== DEFAULT_DASHBOARD_PERIOD) ?? DEFAULT_DASHBOARD_PERIOD
      signIn(['ORDERS_READ'])
      mockDashboard()
      renderPage(`/admin?days=${period}`)

      await waitFor(() => expect(requests.find((request) => request.endpoint === 'summary')).toBeDefined())

      expect(requests.find((request) => request.endpoint === 'summary')?.days).toBe(String(period))
    })

    it('ignores a period that is not allowed', async () => {
      signIn(['ORDERS_READ'])
      mockDashboard()
      renderPage('/admin?days=999')

      await waitFor(() => expect(requests.find((request) => request.endpoint === 'summary')).toBeDefined())

      expect(requests.find((request) => request.endpoint === 'summary')?.days).toBe(String(DEFAULT_DASHBOARD_PERIOD))
    })

    it('does not send the period for the lists that do not depend on it', async () => {
      signIn(['ORDERS_READ'])
      mockDashboard()
      renderPage()

      await waitFor(() => expect(requests.find((request) => request.endpoint === 'recent-orders')).toBeDefined())

      expect(requests.find((request) => request.endpoint === 'recent-orders')?.days).toBeNull()
    })
  })

  describe('when a block fails', () => {
    it('shows an error only in that block and keeps the others', async () => {
      signIn(GROUPS.map((group) => group.permission))
      mockDashboard(['top-products'])
      renderPage()

      expect(await screen.findAllByText('Could not load this block')).toHaveLength(1)
      expectShown(ALL_LABELS)
    })

    it('shows a dash in the count card when its data fails', async () => {
      signIn(['STOCK_READ'])
      mockDashboard(['low-stock'])
      renderPage()

      const card = await screen.findByRole('link', { name: /Low stock variants/ })

      await waitFor(() => expect(card).toHaveTextContent('—'))
    })
  })
})
