import { beforeEach, describe, expect, it } from 'vitest'
import { getFixtures } from '@/demo/data/fixtures'
import { PENDING_ORDER_STATUSES, PENDING_RETURN_STATUSES, salesHandlers } from '@/demo/handlers/salesHandlers'
import type { AdminCustomerResponse } from '@/types/admin/adminCustomer'
import type { AdminOrderDetailsResponse, AdminOrderSummaryResponse } from '@/types/admin/adminOrder'
import type { AdminReturnResponse } from '@/types/admin/adminReturn'
import type { OrderSummaryResponse } from '@/types/order'
import type { PageResponse } from '@/types/page'
import { apiUrl, server } from '@/test/server'

const fixtures = getFixtures()

const getPage = async <T>(path: string) => (await (await fetch(apiUrl(path))).json()) as PageResponse<T>

const isNewestFirst = (dates: string[]) => {
  const times = dates.map((date) => Date.parse(date))

  return times.every((time, index) => index === 0 || times[index - 1] >= time)
}

describe('salesHandlers', () => {
  beforeEach(() => {
    server.use(...salesHandlers)
  })

  describe('orders', () => {
    it('lists the orders newest first', async () => {
      const page = await getPage<AdminOrderSummaryResponse>('/api/admin/orders?size=100')

      expect(page.totalElements).toBe(fixtures.orders.length)
      expect(isNewestFirst(page.content.map((order) => order.createdAt))).toBe(true)
    })

    it('filters by status', async () => {
      const expected = fixtures.orders.filter((order) => order.status === 'DELIVERED').length

      const page = await getPage<AdminOrderSummaryResponse>('/api/admin/orders?size=100&status=DELIVERED')

      expect(page.totalElements).toBe(expected)
      page.content.forEach((order) => expect(order.status).toBe('DELIVERED'))
    })

    it('filters the orders waiting for action', async () => {
      const expected = fixtures.orders.filter((order) => PENDING_ORDER_STATUSES.includes(order.status)).length

      const page = await getPage<AdminOrderSummaryResponse>('/api/admin/orders?size=100&pending=true')

      expect(page.totalElements).toBe(expected)
    })

    it('searches by number, by email and by recipient', async () => {
      const order = fixtures.orders[0]

      const byId = await getPage<AdminOrderSummaryResponse>(`/api/admin/orders?size=100&q=${order.id}`)
      const byEmail = await getPage<AdminOrderSummaryResponse>(
        `/api/admin/orders?size=100&q=${encodeURIComponent(order.customerEmail)}`
      )
      const byName = await getPage<AdminOrderSummaryResponse>(
        `/api/admin/orders?size=100&q=${encodeURIComponent(order.details.recipientName)}`
      )

      expect(byId.content.map((candidate) => candidate.id)).toContain(order.id)
      expect(byEmail.content.map((candidate) => candidate.id)).toContain(order.id)
      expect(byName.content.map((candidate) => candidate.id)).toContain(order.id)
    })
  })

  describe('order details', () => {
    it('gives the order, the customer and the actions of each parcel', async () => {
      const order = fixtures.orders.find((candidate) => candidate.details.shipments.length > 0)!

      const response = await fetch(apiUrl(`/api/admin/orders/${order.id}`))
      const details = (await response.json()) as AdminOrderDetailsResponse

      expect(details.customerEmail).toBe(order.customerEmail)
      expect(details.order.id).toBe(order.id)
      expect(Object.keys(details.shipmentActions).sort()).toEqual(
        order.details.shipments.map((shipment) => String(shipment.id)).sort()
      )
    })

    it('offers to start processing only an order that is paid', async () => {
      const paid = fixtures.orders.find((order) => order.status === 'PAID')!
      const delivered = fixtures.orders.find((order) => order.status === 'DELIVERED')!

      const paidDetails = (await (
        await fetch(apiUrl(`/api/admin/orders/${paid.id}`))
      ).json()) as AdminOrderDetailsResponse
      const deliveredDetails = (await (
        await fetch(apiUrl(`/api/admin/orders/${delivered.id}`))
      ).json()) as AdminOrderDetailsResponse

      expect(paidDetails.nextStatus).toBe('PROCESSING')
      expect(deliveredDetails.nextStatus).toBeUndefined()
    })

    it('answers 404 for an order that does not exist', async () => {
      expect((await fetch(apiUrl('/api/admin/orders/999999'))).status).toBe(404)
    })
  })

  describe('shipping slip', () => {
    it('gives a PDF that mentions the order', async () => {
      const order = fixtures.orders[0]

      const response = await fetch(apiUrl(`/api/admin/orders/${order.id}/shipping-slip`))
      const body = await response.text()

      expect(response.headers.get('Content-Type')).toBe('application/pdf')
      expect(body.startsWith('%PDF')).toBe(true)
      expect(body).toContain(`Order #${order.id}`)
    })

    it('answers 404 for an order that does not exist', async () => {
      expect((await fetch(apiUrl('/api/admin/orders/999999/shipping-slip'))).status).toBe(404)
    })
  })

  describe('returns', () => {
    it('lists the returns newest first', async () => {
      const page = await getPage<AdminReturnResponse>('/api/admin/returns?size=100')

      expect(page.totalElements).toBe(fixtures.returns.length)
      expect(isNewestFirst(page.content.map((item) => item.createdAt))).toBe(true)
    })

    it('filters by status', async () => {
      const page = await getPage<AdminReturnResponse>('/api/admin/returns?size=100&status=REFUNDED')

      page.content.forEach((item) => expect(item.status).toBe('REFUNDED'))
    })

    it('filters the returns waiting for action', async () => {
      const expected = fixtures.returns.filter((item) => PENDING_RETURN_STATUSES.includes(item.response.status)).length

      const page = await getPage<AdminReturnResponse>('/api/admin/returns?size=100&pending=true')

      expect(page.totalElements).toBe(expected)
    })
  })

  describe('customers', () => {
    it('lists the customers newest first, with the number of orders and the last order', async () => {
      const page = await getPage<AdminCustomerResponse>('/api/admin/customers?size=100')

      expect(page.totalElements).toBe(fixtures.customers.length)
      expect(isNewestFirst(page.content.map((customer) => customer.createdAt))).toBe(true)

      page.content.forEach((customer) => {
        const orders = fixtures.orders.filter((order) => order.customerId === customer.id)
        const last = [...orders].sort((a, b) => b.createdAt - a.createdAt)[0]

        expect(customer.orders).toBe(orders.length)
        expect(customer.lastOrderAt).toBe(last?.details.createdAt)
      })
    })

    it('searches by the full name or by the email', async () => {
      const customer = fixtures.customers[0]

      const byName = await getPage<AdminCustomerResponse>(
        `/api/admin/customers?size=100&q=${encodeURIComponent(`${customer.firstName} ${customer.lastName}`)}`
      )
      const byEmail = await getPage<AdminCustomerResponse>(
        `/api/admin/customers?size=100&q=${encodeURIComponent(customer.email)}`
      )

      expect(byName.content.map((candidate) => candidate.id)).toContain(customer.id)
      expect(byEmail.content.map((candidate) => candidate.id)).toContain(customer.id)
    })

    it('gives a customer by id and answers 404 for one that does not exist', async () => {
      const customer = fixtures.customers[0]

      const found = await fetch(apiUrl(`/api/admin/customers/${customer.id}`))
      const missing = await fetch(apiUrl('/api/admin/customers/999999'))

      await expect(found.json()).resolves.toMatchObject({ id: customer.id, email: customer.email })
      expect(missing.status).toBe(404)
    })

    it('lists only the orders of the customer, newest first', async () => {
      const customer = fixtures.customers.find((candidate) =>
        fixtures.orders.some((order) => order.customerId === candidate.id)
      )!
      const expected = fixtures.orders.filter((order) => order.customerId === customer.id).length

      const page = await getPage<OrderSummaryResponse>(`/api/admin/customers/${customer.id}/orders?size=100`)

      expect(page.totalElements).toBe(expected)
      expect(isNewestFirst(page.content.map((order) => order.createdAt))).toBe(true)
    })

    it('lists no orders for a customer that does not exist', async () => {
      const page = await getPage<OrderSummaryResponse>('/api/admin/customers/999999/orders')

      expect(page.content).toEqual([])
    })
  })
})
