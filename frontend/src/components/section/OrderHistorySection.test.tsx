import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { OrderHistorySection } from '@/components/section/OrderHistorySection'
import { LIST_PAGE_SIZE } from '@/constants'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { OrderSummaryResponse } from '@/types/order'

const LocationDisplay = () => <p data-testid="location">{useLocation().search}</p>

const summary = (id: number): OrderSummaryResponse => ({
  id,
  status: 'PAID',
  createdAt: '2026-03-05T10:30:00Z',
  totalAmount: 100,
  currency: 'EUR'
})

const detail = {
  id: 1,
  status: 'DELIVERED',
  createdAt: '2026-03-05T10:30:00Z',
  currency: 'EUR',
  subtotal: 100,
  discountAmount: 0,
  shippingCost: 0,
  taxAmount: 0,
  totalAmount: 100,
  shippingCarrier: 'DHL',
  shippingService: 'Express',
  recipientName: 'Ana Costa',
  addressLine1: 'Rua das Flores 1',
  city: 'Lisboa',
  postalCode: '1000-001',
  country: 'PT',
  phone: '912345678',
  events: [],
  shipments: [],
  returns: [],
  items: []
}

let ordersParams: URLSearchParams | null

const mockOrders = (content: OrderSummaryResponse[], totalPages = 1, totalElements = content.length) =>
  server.use(
    http.get(apiUrl('/api/orders'), ({ request }) => {
      ordersParams = new URL(request.url).searchParams

      return HttpResponse.json({
        content,
        page: 0,
        size: LIST_PAGE_SIZE,
        totalElements,
        totalPages,
        first: true,
        last: totalPages <= 1
      })
    })
  )

const renderSection = (entry = '/') =>
  renderWithProviders(
    <>
      <OrderHistorySection />
      <LocationDisplay />
    </>,
    [entry]
  )

const location = () => screen.getByTestId('location').textContent

describe('OrderHistorySection', () => {
  beforeEach(() => {
    ordersParams = null
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    mockOrders([summary(1), summary(2)])
  })

  it('shows a loading message and then the orders with their count', async () => {
    renderSection()

    expect(screen.getByText('Loading records...')).toBeInTheDocument()
    expect(await screen.findByText('#1')).toBeInTheDocument()
    expect(screen.getByText('#2')).toBeInTheDocument()
    expect(screen.getByText('2 orders')).toBeInTheDocument()
  })

  it('uses the singular for one order', async () => {
    mockOrders([summary(1)])
    renderSection()

    expect(await screen.findByText('1 order')).toBeInTheDocument()
  })

  it('says the orders could not be loaded', async () => {
    server.use(http.get(apiUrl('/api/orders'), () => new HttpResponse(null, { status: 500 })))
    renderSection()

    expect(await screen.findByText('Failed to load orders')).toBeInTheDocument()
  })

  it('says there are no orders yet', async () => {
    mockOrders([])
    renderSection()

    expect(await screen.findByText('No transit records')).toBeInTheDocument()
    expect(screen.getByText("You haven't placed any orders yet.")).toBeInTheDocument()
  })

  it('says no order matches when there are filters', async () => {
    mockOrders([])
    renderSection('/?q=coat')

    expect(await screen.findByText('No orders match the applied filters.')).toBeInTheDocument()
  })

  it('asks for the first page with the default size', async () => {
    renderSection()
    await screen.findByText('#1')

    expect(ordersParams?.get('page')).toBe('0')
    expect(ordersParams?.get('size')).toBe(String(LIST_PAGE_SIZE))
    expect(ordersParams?.has('q')).toBe(false)
    expect(ordersParams?.has('from')).toBe(false)
    expect(ordersParams?.has('to')).toBe(false)
  })

  it('sends the search and the whole days of the date range', async () => {
    renderSection('/?q=coat&from=2026-03-01&to=2026-03-31')
    await screen.findByText('#1')

    expect(ordersParams?.get('q')).toBe('coat')
    expect(ordersParams?.get('from')).toBe('2026-03-01T00:00:00.000Z')
    expect(ordersParams?.get('to')).toBe('2026-03-31T23:59:59.999Z')
  })

  describe('filters', () => {
    it('starts the search field with the text from the URL', async () => {
      renderSection('/?q=coat')
      await screen.findByText('#1')

      expect(screen.getByLabelText('Search')).toHaveValue('coat')
    })

    it('searches when the form is submitted', async () => {
      renderSection()
      await screen.findByText('#1')

      await userEvent.type(screen.getByLabelText('Search'), 'coat{Enter}')

      expect(location()).toBe('?q=coat')
    })

    it('writes the dates to the URL', async () => {
      renderSection()
      await screen.findByText('#1')

      fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-03-01' } })
      fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-03-31' } })

      expect(location()).toBe('?from=2026-03-01&to=2026-03-31')
    })

    it('does not let the end date be before the start date', async () => {
      renderSection('/?from=2026-03-01&to=2026-03-31')
      await screen.findByText('#1')

      expect(screen.getByLabelText('From')).toHaveAttribute('max', '2026-03-31')
      expect(screen.getByLabelText('To')).toHaveAttribute('min', '2026-03-01')
    })

    it('has no limits when no dates were chosen', async () => {
      renderSection()
      await screen.findByText('#1')

      expect(screen.getByLabelText('From')).not.toHaveAttribute('max')
      expect(screen.getByLabelText('To')).not.toHaveAttribute('min')
    })

    it('has no clear button without filters', async () => {
      renderSection()
      await screen.findByText('#1')

      expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
    })

    it('clears the search text and the dates', async () => {
      renderSection('/?q=coat&from=2026-03-01&to=2026-03-31')
      await screen.findByText('#1')

      await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

      expect(screen.getByLabelText('Search')).toHaveValue('')
      expect(location()).toBe('')
      expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
    })
  })

  describe('pagination', () => {
    it('has no pagination when everything fits in one page', async () => {
      renderSection()
      await screen.findByText('#1')

      expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument()
    })

    it('goes to the next page', async () => {
      mockOrders([summary(1), summary(2)], 3, 25)
      renderSection()
      await screen.findByText('#1')

      await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

      expect(location()).toBe('?page=2')
      await waitFor(() => expect(ordersParams?.get('page')).toBe('1'))
    })

    it('moves back to the last page when the page asked for does not exist', async () => {
      mockOrders([summary(1)], 3, 25)
      renderSection('/?page=9')

      await waitFor(() => expect(location()).toBe('?page=3'))
    })
  })

  describe('order detail', () => {
    beforeEach(() => {
      server.use(http.get(apiUrl('/api/orders/1'), () => HttpResponse.json(detail)))
    })

    it('opens the detail of the chosen order', async () => {
      renderSection()
      await screen.findByText('#1')

      await userEvent.click(screen.getAllByRole('button', { name: /Detail/ })[0])

      expect(await screen.findByRole('heading', { name: '#1' })).toBeInTheDocument()
    })

    it('closes the detail', async () => {
      renderSection()
      await screen.findByText('#1')
      await userEvent.click(screen.getAllByRole('button', { name: /Detail/ })[0])
      await screen.findByRole('heading', { name: '#1' })

      await userEvent.click(screen.getByRole('button', { name: 'Close' }))

      expect(screen.queryByRole('heading', { name: '#1' })).not.toBeInTheDocument()
    })
  })
})
