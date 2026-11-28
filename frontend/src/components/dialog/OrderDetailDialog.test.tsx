import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { delay, http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { OrderDetailDialog } from '@/components/dialog/OrderDetailDialog'
import { apiUrl, server } from '@/test/server'
import { downloadFile } from '@/utils/download'
import { formatDate, formatDateTime } from '@/utils/format'
import type { OrderDetailsResponse, OrderItemResponse, OrderReturnResponse } from '@/types/order'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/utils/download', () => ({ downloadFile: vi.fn() }))

const item: OrderItemResponse = {
  id: 11,
  ref: 'REF-11',
  productName: 'Rain Jacket',
  color: 'BLACK',
  size: 'M',
  quantity: 2,
  unitPrice: 50,
  lineTotal: 100,
  returnableQuantity: 2
}

const baseOrder: OrderDetailsResponse = {
  id: 7,
  status: 'DELIVERED',
  createdAt: '2026-03-05T10:30:00Z',
  currency: 'EUR',
  subtotal: 100,
  discountAmount: 0,
  shippingCost: 5,
  taxAmount: 0,
  totalAmount: 105,
  shippingCarrier: 'DHL',
  shippingService: 'Express',
  recipientName: 'Ana Silva',
  addressLine1: 'Rua das Flores 1',
  city: 'Lisboa',
  postalCode: '1000-001',
  country: 'PT',
  phone: '912345678',
  events: [],
  shipments: [],
  returns: [],
  items: [item]
}

const orderReturn = (overrides: Partial<OrderReturnResponse> = {}): OrderReturnResponse => ({
  id: 3,
  status: 'REQUESTED',
  reason: 'DOES_NOT_FIT',
  createdAt: '2026-03-10T09:00:00Z',
  items: [{ orderItemId: 11, quantity: 1 }],
  ...overrides
})

const mockOrder = (overrides: Partial<OrderDetailsResponse> = {}) =>
  server.use(http.get(apiUrl('/api/orders/7'), () => HttpResponse.json({ ...baseOrder, ...overrides })))

const renderDialog = (orderId: number | null = 7) => {
  const onClose = vi.fn()
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <OrderDetailDialog orderId={orderId} onClose={onClose} />
      </MemoryRouter>
    </QueryClientProvider>
  )

  return { onClose, container }
}

describe('OrderDetailDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    mockOrder()
  })

  it('renders nothing without an order id', () => {
    const { container } = renderDialog(null)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows a loading message while the order loads', () => {
    renderDialog()

    expect(screen.getByRole('heading', { name: '#7' })).toBeInTheDocument()
    expect(screen.getByText('Loading manifest...')).toBeInTheDocument()
  })

  it('says the order could not be loaded', async () => {
    server.use(http.get(apiUrl('/api/orders/7'), () => new HttpResponse(null, { status: 404 })))
    renderDialog()

    expect(await screen.findByText('Failed to load order')).toBeInTheDocument()
  })

  it('shows the date and the recipient in the header', async () => {
    renderDialog()

    expect(await screen.findByText(`${formatDateTime(baseOrder.createdAt)} · Ana Silva`)).toBeInTheDocument()
  })

  it('shows the status, the address and the carrier', async () => {
    renderDialog()

    expect(await screen.findByText('Delivered')).toBeInTheDocument()
    expect(screen.getByText('Rua das Flores 1')).toBeInTheDocument()
    expect(screen.getByText('1000-001 Lisboa')).toBeInTheDocument()
    expect(screen.getByText('Portugal')).toBeInTheDocument()
    expect(screen.getByText('DHL')).toBeInTheDocument()
    expect(screen.getByText('Express')).toBeInTheDocument()
  })

  it('shows a dash when there is no carrier yet', async () => {
    mockOrder({ shippingCarrier: '', shippingService: '' })
    renderDialog()

    expect(await screen.findByText('—')).toBeInTheDocument()
    expect(screen.queryByText('Express')).not.toBeInTheDocument()
  })

  it('lists the items and the totals', async () => {
    mockOrder({ discountAmount: 10, discountCode: 'SAVE10', totalAmount: 95 })
    renderDialog()

    expect(await screen.findByText('Items (1)')).toBeInTheDocument()
    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('Discount (SAVE10)')).toBeInTheDocument()
    expect(screen.getByText('Total')).toBeInTheDocument()
  })

  describe('cancelling', () => {
    it('offers to cancel a paid order and opens the confirmation', async () => {
      mockOrder({ status: 'PAID' })
      renderDialog()

      await userEvent.click(await screen.findByRole('button', { name: 'Cancel order' }))

      expect(screen.getByRole('heading', { name: 'Order #7' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Keep order' })).toBeInTheDocument()
    })

    it('closes the confirmation without closing the order', async () => {
      mockOrder({ status: 'PAID' })
      const { onClose } = renderDialog()
      await userEvent.click(await screen.findByRole('button', { name: 'Cancel order' }))

      await userEvent.click(screen.getByRole('button', { name: 'Keep order' }))

      expect(screen.queryByRole('button', { name: 'Keep order' })).not.toBeInTheDocument()
      expect(onClose).not.toHaveBeenCalled()
    })

    it.each(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const)(
      'does not offer to cancel an order that is %s',
      async (status) => {
        mockOrder({ status })
        renderDialog()
        await screen.findByText('Items (1)')

        expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument()
      }
    )
  })

  describe('timeline and parcels', () => {
    it('hides the timeline when there are no events', async () => {
      renderDialog()
      await screen.findByText('Items (1)')

      expect(screen.queryByRole('heading', { name: 'Timeline' })).not.toBeInTheDocument()
    })

    it('shows the timeline when there are events', async () => {
      mockOrder({
        events: [
          { status: 'PAID', occurredAt: '2026-03-05T10:31:00Z' },
          { status: 'SHIPPED', occurredAt: '2026-03-06T08:00:00Z' }
        ]
      })
      renderDialog()

      expect(await screen.findByRole('heading', { name: 'Timeline' })).toBeInTheDocument()
      expect(screen.getByText(formatDateTime('2026-03-06T08:00:00Z'))).toBeInTheDocument()
    })

    it('hides the parcels when nothing was shipped', async () => {
      renderDialog()
      await screen.findByText('Items (1)')

      expect(screen.queryByText(/^Parcels/)).not.toBeInTheDocument()
    })

    it('shows the parcels and their tracking number', async () => {
      mockOrder({
        shipments: [{ id: 1, trackingNumber: 'TRK123', status: 'IN_TRANSIT', items: [], events: [] }]
      })
      renderDialog()

      expect(await screen.findByText('Parcels (1)')).toBeInTheDocument()
      expect(screen.getByText('Box 1')).toBeInTheDocument()
      expect(screen.getByText('TRK123')).toBeInTheDocument()
    })
  })

  describe('returning items', () => {
    it('does not offer a return when the order is no longer returnable', async () => {
      renderDialog()
      await screen.findByText('Items (1)')

      expect(screen.queryByRole('button', { name: 'Return items' })).not.toBeInTheDocument()
      expect(screen.queryByText(/Returns accepted until/)).not.toBeInTheDocument()
    })

    it('shows until when returns are accepted', async () => {
      mockOrder({ returnableUntil: '2026-04-05T00:00:00Z' })
      renderDialog()

      expect(
        await screen.findByText(`Returns accepted until ${formatDate('2026-04-05T00:00:00Z')}`)
      ).toBeInTheDocument()
    })

    it('opens the return form', async () => {
      mockOrder({ returnableUntil: '2026-04-05T00:00:00Z' })
      renderDialog()

      await userEvent.click(await screen.findByRole('button', { name: 'Return items' }))

      expect(screen.getByRole('button', { name: 'Request return' })).toBeInTheDocument()
    })

    it('hides the returns section when there are none', async () => {
      renderDialog()
      await screen.findByText('Items (1)')

      expect(screen.queryByRole('heading', { name: /^Returns/ })).not.toBeInTheDocument()
    })

    it('lists the returns already requested', async () => {
      mockOrder({ returns: [orderReturn()] })
      renderDialog()

      expect(await screen.findByText('Requested')).toBeInTheDocument()
      expect(screen.getByText('Does not fit')).toBeInTheDocument()
    })
  })

  describe('return slip', () => {
    beforeEach(() => {
      server.use(http.get(apiUrl('/api/orders/7/returns/3/slip'), () => HttpResponse.text('pdf')))
    })

    it('only offers the slip for an approved return', async () => {
      mockOrder({ returns: [orderReturn({ status: 'REQUESTED' }), orderReturn({ id: 4, status: 'REJECTED' })] })
      renderDialog()
      await screen.findByText('Rejected')

      expect(screen.queryByRole('button', { name: 'Print return slip' })).not.toBeInTheDocument()
    })

    it('downloads the slip of an approved return', async () => {
      mockOrder({ returns: [orderReturn({ status: 'APPROVED' })] })
      renderDialog()

      await userEvent.click(await screen.findByRole('button', { name: 'Print return slip' }))

      await waitFor(() => expect(downloadFile).toHaveBeenCalledOnce())
      expect(vi.mocked(downloadFile).mock.calls[0][1]).toBe('return-3-slip.pdf')
    })

    it('blocks the button while the slip is downloading', async () => {
      server.use(
        http.get(apiUrl('/api/orders/7/returns/3/slip'), async () => {
          await delay(100)

          return HttpResponse.text('pdf')
        })
      )
      mockOrder({ returns: [orderReturn({ status: 'APPROVED' })] })
      renderDialog()

      await userEvent.click(await screen.findByRole('button', { name: 'Print return slip' }))

      expect(screen.getByRole('button', { name: 'Print return slip' })).toBeDisabled()
      await waitFor(() => expect(downloadFile).toHaveBeenCalledOnce())
    })

    it('tells the customer when the slip cannot be downloaded', async () => {
      server.use(http.get(apiUrl('/api/orders/7/returns/3/slip'), () => new HttpResponse(null, { status: 500 })))
      mockOrder({ returns: [orderReturn({ status: 'APPROVED' })] })
      renderDialog()

      await userEvent.click(await screen.findByRole('button', { name: 'Print return slip' }))

      await waitFor(() => expect(toast.error).toHaveBeenCalled())
      expect(downloadFile).not.toHaveBeenCalled()
    })
  })

  it('closes with the close button', async () => {
    const { onClose } = renderDialog()
    await screen.findByText('Items (1)')

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalledOnce()
  })
})
