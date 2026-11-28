import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ORDER_STATUS_LABELS, RETURN_REASON_LABELS, SHIPMENT_STATUS_LABELS } from '@/constants'
import { AdminOrderDetails } from '@/pages/admin/AdminOrderDetails'
import { useAuthStore } from '@/store/useAuthStore'
import type { AdminOrderDetailsResponse } from '@/types/admin/adminOrder'
import type { OrderDetailsResponse } from '@/types/order'
import { buildUser } from '@/test/builders'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { downloadFile } from '@/utils/download'
import { formatDateTime } from '@/utils/format'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))
vi.mock('@/utils/download', () => ({ downloadFile: vi.fn() }))

const initialAuthState = useAuthStore.getInitialState()

const buildOrder = (overrides: Partial<OrderDetailsResponse> = {}): OrderDetailsResponse => ({
  id: 42,
  status: 'PAID',
  createdAt: '2026-03-10T12:00:00Z',
  currency: 'EUR',
  subtotal: 200,
  discountAmount: 0,
  shippingCost: 5,
  taxAmount: 0,
  totalAmount: 205,
  shippingCarrier: 'DHL',
  shippingService: 'Express',
  recipientName: 'Ana Costa',
  addressLine1: 'Rua A 1',
  city: 'Lisboa',
  postalCode: '1000-001',
  country: 'PT',
  phone: '+351900000000',
  events: [],
  shipments: [],
  returns: [],
  items: [
    {
      id: 1,
      ref: 'REF-1',
      productName: 'Rain Jacket',
      color: 'BLACK',
      size: 'M',
      quantity: 2,
      unitPrice: 100,
      lineTotal: 200,
      returnableQuantity: 2
    }
  ],
  ...overrides
})

const buildDetails = (
  order: Partial<OrderDetailsResponse> = {},
  overrides: Partial<AdminOrderDetailsResponse> = {}
): AdminOrderDetailsResponse => ({
  customerName: 'Bruno Lopes',
  customerEmail: 'bruno@mail.com',
  shipmentActions: {},
  order: buildOrder(order),
  ...overrides
})

const shipment = {
  id: 7,
  trackingNumber: 'TRK-1',
  status: 'PRE_TRANSIT' as const,
  items: [],
  events: []
}

interface Call {
  method: string
  path: string
  body: unknown
}

let calls: Call[]

const mockOrder = (details: AdminOrderDetailsResponse) =>
  server.use(http.get(apiUrl('/api/admin/orders/42'), () => HttpResponse.json(details)))

const mockPut = (path: string, status = 204, body?: object) =>
  server.use(
    http.put(apiUrl(path), async ({ request }) => {
      calls.push({ method: 'PUT', path: new URL(request.url).pathname, body: await request.json() })

      return body ? HttpResponse.json(body, { status }) : new HttpResponse(null, { status })
    })
  )

const signIn = (permissions: ReturnType<typeof buildUser>['permissions'] = ['ORDERS_WRITE']) =>
  useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/admin/orders/:id" element={<AdminOrderDetails />} />
    </Routes>,
    ['/admin/orders/42']
  )

describe('AdminOrderDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    calls = []
    useAuthStore.setState(initialAuthState, true)
  })

  describe('loading', () => {
    it('shows a loading message and then the order', async () => {
      mockOrder(buildDetails())
      renderPage()

      expect(screen.getByText('Loading...')).toBeInTheDocument()
      expect(await screen.findByRole('heading', { level: 1, name: 'Order #42' })).toBeInTheDocument()
    })

    it('says the order could not be loaded', async () => {
      server.use(http.get(apiUrl('/api/admin/orders/42'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      expect(await screen.findByText('Could not load the order')).toBeInTheDocument()
    })
  })

  describe('content', () => {
    it('shows the date, the status, the customer, the address and the carrier', async () => {
      mockOrder(buildDetails())
      renderPage()

      expect(await screen.findByText(formatDateTime('2026-03-10T12:00:00Z'))).toBeInTheDocument()
      expect(screen.getByText(ORDER_STATUS_LABELS.PAID)).toBeInTheDocument()
      expect(screen.getByText('Bruno Lopes')).toBeInTheDocument()
      expect(screen.getByText('bruno@mail.com')).toBeInTheDocument()
      expect(screen.getByText('Ana Costa')).toBeInTheDocument()
      expect(screen.getByText('Rua A 1')).toBeInTheDocument()
      expect(screen.getByText('DHL')).toBeInTheDocument()
      expect(screen.getByText('Express')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /Orders/ })).toHaveAttribute('href', '/admin/orders')
    })

    it('shows a dash when there is no carrier', async () => {
      mockOrder(buildDetails({ shippingCarrier: '', shippingService: '' }))
      renderPage()

      expect(await screen.findByText('—')).toBeInTheDocument()
    })

    it('lists the items and the totals', async () => {
      mockOrder(buildDetails())
      renderPage()

      expect(await screen.findByText('Rain Jacket')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /^Items/ })).toBeInTheDocument()
      expect(screen.getByText('Total').nextElementSibling).toHaveTextContent(priceText(205))
    })

    it('shows the timeline only when there are events', async () => {
      mockOrder(
        buildDetails({
          status: 'DELIVERED',
          events: [
            { status: 'PAID', occurredAt: '2026-03-10T12:00:00Z' },
            { status: 'SHIPPED', occurredAt: '2026-03-11T12:00:00Z' }
          ]
        })
      )
      renderPage()

      expect(await screen.findByText('Timeline')).toBeInTheDocument()
      expect(screen.getByText(ORDER_STATUS_LABELS.PAID)).toBeInTheDocument()
      expect(screen.getByText(ORDER_STATUS_LABELS.SHIPPED)).toBeInTheDocument()
    })

    it('hides the timeline, the parcels and the returns when there are none', async () => {
      mockOrder(buildDetails())
      renderPage()

      await screen.findByText('Rain Jacket')

      expect(screen.queryByText('Timeline')).not.toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: /^Parcels/ })).not.toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: /^Returns/ })).not.toBeInTheDocument()
    })

    it('shows the returns of the order', async () => {
      mockOrder(
        buildDetails({
          returns: [
            {
              id: 1,
              status: 'REQUESTED',
              reason: 'DEFECTIVE',
              createdAt: '2026-03-12T12:00:00Z',
              items: [{ orderItemId: 1, quantity: 1 }]
            }
          ]
        })
      )
      renderPage()

      expect(await screen.findByRole('heading', { name: /^Returns/ })).toBeInTheDocument()
      expect(screen.getByText(RETURN_REASON_LABELS.DEFECTIVE)).toBeInTheDocument()
    })

    it.each(['PROCESSING', 'SHIPPED'] as const)('explains an order %s without parcels', async (status) => {
      mockOrder(buildDetails({ status }))
      renderPage()

      expect(await screen.findByText(/No parcels were created for this order/)).toBeInTheDocument()
    })

    it('does not explain missing parcels on an order that has not reached that point', async () => {
      mockOrder(buildDetails({ status: 'PAID' }))
      renderPage()

      await screen.findByText('Rain Jacket')

      expect(screen.queryByText(/No parcels were created/)).not.toBeInTheDocument()
    })
  })

  describe('shipping slip', () => {
    it('downloads the slip', async () => {
      mockOrder(buildDetails())
      server.use(
        http.get(
          apiUrl('/api/admin/orders/42/shipping-slip'),
          () => new HttpResponse('pdf', { headers: { 'Content-Type': 'application/pdf' } })
        )
      )
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Shipping slip' }))

      await waitFor(() => expect(downloadFile).toHaveBeenCalledWith(expect.anything(), 'order-42-shipping-slip.pdf'))
    })

    it('says the slip could not be downloaded', async () => {
      mockOrder(buildDetails())
      server.use(http.get(apiUrl('/api/admin/orders/42/shipping-slip'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Shipping slip' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not download the shipping slip')
    })

    it('is not offered for a canceled order', async () => {
      mockOrder(buildDetails({ status: 'CANCELED_REFUNDED' }))
      renderPage()

      await screen.findByText('Rain Jacket')

      expect(screen.queryByRole('button', { name: 'Shipping slip' })).not.toBeInTheDocument()
    })
  })

  describe('moving the order forward', () => {
    it('offers the next status and applies it', async () => {
      signIn()
      mockOrder(buildDetails({}, { nextStatus: 'PROCESSING' }))
      mockPut('/api/admin/orders/42/status')
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Start processing' }))

      await waitFor(() =>
        expect(calls).toContainEqual({
          method: 'PUT',
          path: '/api/admin/orders/42/status',
          body: { status: 'PROCESSING' }
        })
      )
      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(`Order #42 moved to ${ORDER_STATUS_LABELS.PROCESSING}`)
      )
    })

    it('shows the message the server sends when it refuses', async () => {
      signIn()
      mockOrder(buildDetails({}, { nextStatus: 'PROCESSING' }))
      mockPut('/api/admin/orders/42/status', 409, { message: 'Invalid transition' })
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Start processing' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Invalid transition')
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('shows a default message when the server sends none', async () => {
      signIn()
      mockOrder(buildDetails({}, { nextStatus: 'PROCESSING' }))
      mockPut('/api/admin/orders/42/status', 500)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Start processing' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not update the order')
    })

    it('blocks the button while it works', async () => {
      signIn()
      mockOrder(buildDetails({}, { nextStatus: 'PROCESSING' }))
      server.use(
        http.put(apiUrl('/api/admin/orders/42/status'), async () => {
          await delay(100)

          return new HttpResponse(null, { status: 204 })
        })
      )
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Start processing' }))

      expect(screen.getByRole('button', { name: 'Start processing' })).toBeDisabled()
      await waitFor(() => expect(toast.success).toHaveBeenCalled())
    })

    it('offers nothing without permission to edit', async () => {
      signIn([])
      mockOrder(buildDetails({}, { nextStatus: 'PROCESSING' }))
      renderPage()

      await screen.findByText('Rain Jacket')

      expect(screen.queryByRole('button', { name: 'Start processing' })).not.toBeInTheDocument()
    })

    it('offers nothing when there is no next status', async () => {
      signIn()
      mockOrder(buildDetails())
      renderPage()

      await screen.findByText('Rain Jacket')

      expect(screen.queryByRole('button', { name: 'Start processing' })).not.toBeInTheDocument()
    })
  })

  describe('parcels', () => {
    const withParcel = () => buildDetails({ shipments: [shipment] }, { shipmentActions: { '7': ['IN_TRANSIT'] } })

    it('lists the parcels', async () => {
      mockOrder(withParcel())
      renderPage()

      expect(await screen.findByRole('heading', { name: /^Parcels/ })).toBeInTheDocument()
      expect(screen.getByText('Box 1')).toBeInTheDocument()
      expect(screen.getByText('TRK-1')).toBeInTheDocument()
    })

    it('moves a parcel to its next status', async () => {
      signIn()
      mockOrder(withParcel())
      mockPut('/api/admin/orders/42/shipments/7/status')
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Shipped' }))

      await waitFor(() =>
        expect(calls).toContainEqual({
          method: 'PUT',
          path: '/api/admin/orders/42/shipments/7/status',
          body: { status: 'IN_TRANSIT' }
        })
      )
      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(`Parcel moved to ${SHIPMENT_STATUS_LABELS.IN_TRANSIT}`)
      )
    })

    it('shows a default message when the parcel update fails', async () => {
      signIn()
      mockOrder(withParcel())
      mockPut('/api/admin/orders/42/shipments/7/status', 500)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Shipped' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not update the parcel')
    })

    it('offers no parcel action without permission to edit', async () => {
      signIn([])
      mockOrder(withParcel())
      renderPage()

      await screen.findByText('Box 1')

      expect(screen.queryByRole('button', { name: 'Shipped' })).not.toBeInTheDocument()
    })

    it('offers no parcel action when none is allowed', async () => {
      signIn()
      mockOrder(buildDetails({ shipments: [shipment] }))
      renderPage()

      await screen.findByText('Box 1')

      expect(screen.queryByRole('button', { name: 'Shipped' })).not.toBeInTheDocument()
    })
  })
})
