import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DAY, roundMoney } from '@/demo/data/random'
import { getFixtures, type DemoFixtures } from '@/demo/data/fixtures'
import { LOW_STOCK_THRESHOLD } from '@/demo/handlers/catalogHandlers'
import { dashboardHandlers } from '@/demo/handlers/dashboardHandlers'
import { PENDING_ORDER_STATUSES, PENDING_RETURN_STATUSES } from '@/demo/handlers/salesHandlers'
import type { AdminDashboardEndpoints } from '@/types/admin/adminDashboard'
import { apiUrl, server } from '@/test/server'

const NOW = new Date('2026-06-01T12:00:00Z').getTime()
const DEFAULT_DAYS = 30

let fixtures: DemoFixtures

const periodOf = (days = DEFAULT_DAYS) => {
  const tomorrow = new Date(NOW)

  tomorrow.setHours(24, 0, 0, 0)

  const end = tomorrow.getTime()
  const start = end - days * DAY

  return { start, end, previousStart: start - days * DAY }
}

const isWithin = (timestamp: number, from: number, to: number) => timestamp >= from && timestamp < to

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

const get = async <E extends keyof AdminDashboardEndpoints>(endpoint: E, query = '') => {
  const response = await fetch(apiUrl(`/api/admin/dashboard/${endpoint}${query}`))

  return (await response.json()) as AdminDashboardEndpoints[E]
}

const ordersIn = (from: number, to: number) => fixtures.orders.filter((order) => isWithin(order.createdAt, from, to))

const refundsIn = (from: number, to: number) =>
  fixtures.returns.filter((item) => item.refundedAt !== undefined && isWithin(item.refundedAt, from, to))

const isDescending = (values: number[]) => values.every((value, index) => index === 0 || values[index - 1] >= value)

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  fixtures = getFixtures()
})

afterAll(() => {
  vi.useRealTimers()
})

describe('dashboardHandlers', () => {
  beforeEach(() => {
    server.use(...dashboardHandlers)
  })

  it('answers 404 for an endpoint that does not exist', async () => {
    const response = await fetch(apiUrl('/api/admin/dashboard/nope'))

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ message: 'Not found' })
  })

  describe('period', () => {
    it.each([
      ['', 30],
      ['?days=7', 7],
      ['?days=90', 90],
      ['?days=0', 30],
      ['?days=abc', 30],
      ['?days=-5', 1],
      ['?days=1000', 365]
    ])('uses %s as %i days', async (query, expected) => {
      const sales = await get('sales', query)

      expect(sales).toHaveLength(expected)
    })

    it('lists one point per day, in order and without repeating a date', async () => {
      const sales = await get('sales', '?days=14')
      const dates = sales.map((point) => point.date)

      expect(new Set(dates).size).toBe(14)
      expect(dates).toEqual([...dates].sort())
    })
  })

  describe('summary', () => {
    it('counts the orders and sums the revenue of the period', async () => {
      const { start, end } = periodOf()
      const orders = ordersIn(start, end)
      const gross = sum(orders.map((order) => order.details.totalAmount))
      const refunded = sum(refundsIn(start, end).map((item) => item.response.refundAmount ?? 0))

      const summary = await get('summary')

      expect(summary.orders).toBe(orders.length)
      expect(summary.refunded).toBeCloseTo(refunded, 2)
      expect(summary.netRevenue).toBeCloseTo(gross - refunded, 2)
      expect(summary.averageOrderValue).toBeCloseTo(gross / orders.length, 2)
    })

    it('compares with the period right before', async () => {
      const { start, previousStart } = periodOf()
      const orders = ordersIn(previousStart, start)
      const gross = sum(orders.map((order) => order.details.totalAmount))
      const refunded = sum(refundsIn(previousStart, start).map((item) => item.response.refundAmount ?? 0))

      const summary = await get('summary')

      expect(summary.previousOrders).toBe(orders.length)
      expect(summary.previousRefunded).toBeCloseTo(refunded, 2)
      expect(summary.previousNetRevenue).toBeCloseTo(gross - refunded, 2)
    })
  })

  describe('sales', () => {
    it('spreads every order and its value over the days of the period', async () => {
      const { start, end } = periodOf()
      const orders = ordersIn(start, end)

      const sales = await get('sales')

      expect(sum(sales.map((point) => point.orders))).toBe(orders.length)
      expect(sum(sales.map((point) => point.sales))).toBeCloseTo(
        sum(orders.map((order) => order.details.totalAmount)),
        1
      )
    })

    it('spreads the refunds over the days they were made', async () => {
      const { start, end } = periodOf()
      const refunded = sum(refundsIn(start, end).map((item) => item.response.refundAmount ?? 0))

      const sales = await get('sales')

      expect(sum(sales.map((point) => point.refunds))).toBeCloseTo(refunded, 1)
    })
  })

  describe('orders by status', () => {
    it('counts the orders of the period by status, without empty statuses', async () => {
      const { start, end } = periodOf()

      const statuses = await get('orders-by-status')

      expect(sum(statuses.map((entry) => entry.count))).toBe(ordersIn(start, end).length)
      statuses.forEach((entry) => expect(entry.count).toBeGreaterThan(0))
    })

    it('lists the statuses in the order of the order life', async () => {
      const order = ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'RETURN_REQUESTED', 'REFUNDED']

      const statuses = await get('orders-by-status', '?days=365')
      const positions = statuses.map((entry) => order.indexOf(entry.status))

      expect(positions).toEqual([...positions].sort((a, b) => a - b))
    })
  })

  describe('units sold', () => {
    const unitsInPeriod = (days = DEFAULT_DAYS) => {
      const { start, end } = periodOf(days)

      return ordersIn(start, end).flatMap((order) => order.lines)
    }

    it('adds up the units sold by category, most sold first', async () => {
      const categories = await get('sales-by-category')

      expect(sum(categories.map((entry) => entry.unitsSold))).toBe(sum(unitsInPeriod().map((line) => line.quantity)))
      expect(isDescending(categories.map((entry) => entry.unitsSold))).toBe(true)
    })

    it('lists at most five top products, most sold first, with the right units', async () => {
      const units = new Map<number, number>()

      unitsInPeriod().forEach((line) => units.set(line.productId, (units.get(line.productId) ?? 0) + line.quantity))

      const expected = [...units.values()].sort((a, b) => b - a).slice(0, 5)
      const top = await get('top-products')

      expect(top.map((product) => product.unitsSold)).toEqual(expected)
    })

    it('lists at most five discount codes, most used first, with the right counts', async () => {
      const { start, end } = periodOf()
      const counts = new Map<string, number>()

      ordersIn(start, end).forEach((order) => {
        if (order.discountCode) {
          counts.set(order.discountCode, (counts.get(order.discountCode) ?? 0) + 1)
        }
      })

      const expected = [...counts.values()].sort((a, b) => b - a).slice(0, 5)
      const codes = await get('top-discount-codes')

      expect(codes.map((code) => code.orders)).toEqual(expected)
    })
  })

  describe('lists of the latest', () => {
    it('gives the five latest orders, newest first', async () => {
      const expected = [...fixtures.orders]
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 5)
        .map((order) => order.id)

      const orders = await get('recent-orders')

      expect(orders.map((order) => order.id)).toEqual(expected)
    })

    it('gives the five latest records of activity, newest first', async () => {
      const expected = [...fixtures.auditLogs]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 5)
        .map((log) => log.id)

      const activity = await get('recent-activity')

      expect(activity.map((log) => log.id)).toEqual(expected)
    })
  })

  describe('what is waiting for action', () => {
    it('counts the orders waiting for action', async () => {
      const expected = fixtures.orders.filter((order) => PENDING_ORDER_STATUSES.includes(order.status)).length

      await expect(get('pending-orders')).resolves.toEqual({ count: expected })
    })

    it('counts the returns waiting for action', async () => {
      const expected = fixtures.returns.filter((item) => PENDING_RETURN_STATUSES.includes(item.response.status)).length

      await expect(get('pending-returns')).resolves.toEqual({ count: expected })
    })

    it('lists at most five returns to handle, oldest first, all waiting for action', async () => {
      const returns = await get('returns-to-handle')

      expect(returns.length).toBeLessThanOrEqual(5)
      returns.forEach((item) => expect(PENDING_RETURN_STATUSES).toContain(item.status))

      const dates = returns.map((item) => Date.parse(item.createdAt))

      expect(dates).toEqual([...dates].sort((a, b) => a - b))
    })
  })

  describe('stock', () => {
    const lowStock = () =>
      fixtures.products
        .filter((product) => product.active)
        .flatMap((product) => product.skus.filter((sku) => sku.active && sku.stock <= LOW_STOCK_THRESHOLD))

    it('counts the variants with low stock', async () => {
      await expect(get('low-stock')).resolves.toEqual({ count: lowStock().length })
    })

    it('lists at most five variants with the lowest stock, lowest first', async () => {
      const stock = await get('lowest-stock')

      expect(stock).toHaveLength(Math.min(5, lowStock().length))
      stock.forEach((item) => expect(item.stock).toBeLessThanOrEqual(LOW_STOCK_THRESHOLD))

      const levels = stock.map((item) => item.stock)

      expect(levels).toEqual([...levels].sort((a, b) => a - b))
    })
  })

  describe('customers', () => {
    it('counts the new customers of the period and of the one before, and the total', async () => {
      const { start, end, previousStart } = periodOf()
      const { customers } = fixtures

      const result = await get('customers')

      expect(result.newCustomers).toBe(customers.filter((customer) => isWithin(customer.createdAt, start, end)).length)
      expect(result.previousNewCustomers).toBe(
        customers.filter((customer) => isWithin(customer.createdAt, previousStart, start)).length
      )
      expect(result.totalCustomers).toBe(customers.length)
    })
  })

  describe('reviews', () => {
    it('counts the new reviews of the period and of the one before', async () => {
      const { start, end, previousStart } = periodOf()
      const { reviews } = fixtures

      const result = await get('reviews')

      expect(result.newReviews).toBe(reviews.filter((review) => isWithin(review.createdAt, start, end)).length)
      expect(result.previousNewReviews).toBe(
        reviews.filter((review) => isWithin(review.createdAt, previousStart, start)).length
      )
    })

    it('averages the ratings of the period', async () => {
      const { start, end } = periodOf()
      const ratings = fixtures.reviews
        .filter((review) => isWithin(review.createdAt, start, end))
        .map((review) => review.rating)

      const result = await get('reviews')

      expect(result.averageRating).toBe(roundMoney(sum(ratings) / ratings.length))
    })
  })
})
