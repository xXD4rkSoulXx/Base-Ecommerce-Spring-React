import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getFixtures, type DemoFixtures } from '@/demo/data/fixtures'

const NOW = new Date('2026-06-01T12:00:00Z').getTime()
const FREE_SHIPPING_THRESHOLD = 100
const SHIPPING_COST = 4.9
const TAX_RATE = 0.23

let fixtures: DemoFixtures

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  fixtures = getFixtures()
})

afterAll(() => {
  vi.useRealTimers()
})

describe('demo orders', () => {
  it('has unique ids that start at 1001', () => {
    const ids = fixtures.orders.map((order) => order.id)

    expect(new Set(ids).size).toBe(ids.length)
    expect(Math.min(...ids)).toBe(1001)
  })

  it('belongs to customers that exist', () => {
    const emails = new Set(fixtures.customers.map((customer) => customer.email))

    fixtures.orders.forEach((order) => expect(emails.has(order.customerEmail)).toBe(true))
  })

  it('only buys products and variants that exist', () => {
    fixtures.orders.forEach((order) =>
      order.lines.forEach((line) => {
        const product = fixtures.products.find((candidate) => candidate.id === line.productId)

        expect(product).toBeDefined()
        expect(product?.skus.some((sku) => sku.id === line.skuId)).toBe(true)
      })
    )
  })

  it('prices each line as the unit price times the quantity', () => {
    fixtures.orders.forEach((order) =>
      order.details.items.forEach((item) => expect(item.lineTotal).toBeCloseTo(item.unitPrice * item.quantity, 2))
    )
  })

  it('adds the lines up into the subtotal', () => {
    fixtures.orders.forEach(({ details }) => {
      const sum = details.items.reduce((total, item) => total + item.lineTotal, 0)

      expect(details.subtotal).toBeCloseTo(sum, 2)
    })
  })

  it('applies the percentage of the discount code and nothing without one', () => {
    fixtures.orders.forEach(({ details }) => {
      if (!details.discountCode) {
        expect(details.discountAmount).toBe(0)

        return
      }

      const code = fixtures.discountCodes.find((candidate) => candidate.code === details.discountCode)

      expect(code).toBeDefined()

      const expected = (details.subtotal * (code?.discountPercentage ?? 0)) / 100

      expect(Math.abs(details.discountAmount - expected)).toBeLessThanOrEqual(0.005 + 1e-9)
    })
  })

  it('never uses the code that is not usable yet', () => {
    fixtures.orders.forEach(({ details }) => expect(details.discountCode).not.toBe('NEWYEAR12'))
  })

  it('charges shipping only below the free shipping threshold', () => {
    fixtures.orders.forEach(({ details }) => {
      const expected = details.subtotal - details.discountAmount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST

      expect(details.shippingCost).toBe(expected)
    })
  })

  it('totals the subtotal, minus the discount, plus the shipping', () => {
    fixtures.orders.forEach(({ details }) =>
      expect(details.totalAmount).toBeCloseTo(details.subtotal - details.discountAmount + details.shippingCost, 2)
    )
  })

  it('includes the tax in the total', () => {
    fixtures.orders.forEach(({ details }) =>
      expect(details.taxAmount).toBeCloseTo((details.totalAmount * TAX_RATE) / (1 + TAX_RATE), 2)
    )
  })

  it('has no parcels while it is only paid and at least one afterwards', () => {
    fixtures.orders.forEach(({ details }) => {
      if (details.status === 'PAID') {
        expect(details.shipments).toEqual([])
      } else {
        expect(details.shipments.length).toBeGreaterThan(0)
      }
    })
  })

  it('puts every item of the order in a parcel, with the right quantity', () => {
    fixtures.orders
      .filter(({ details }) => details.status !== 'PAID')
      .forEach(({ details }) => {
        const shipped = new Map<number, number>()

        details.shipments.forEach((shipment) =>
          shipment.items.forEach((item) =>
            shipped.set(item.orderItemId, (shipped.get(item.orderItemId) ?? 0) + item.quantity)
          )
        )

        details.items.forEach((item) => expect(shipped.get(item.id)).toBe(item.quantity))
      })
  })

  it('tells its history in order, starting with the payment and never in the future', () => {
    fixtures.orders.forEach(({ details }) => {
      const times = details.events.map((event) => Date.parse(event.occurredAt))

      expect(details.events[0].status).toBe('PAID')
      expect(times).toEqual([...times].sort((a, b) => a - b))
      times.forEach((time) => expect(time).toBeLessThanOrEqual(NOW))
    })
  })

  it('has a deadline to return only once it was delivered', () => {
    fixtures.orders.forEach(({ details }) => {
      const delivered = ['DELIVERED', 'RETURN_REQUESTED', 'REFUNDED'].includes(details.status)

      expect(details.returnableUntil !== undefined).toBe(delivered)
    })
  })
})

describe('demo returns', () => {
  it('has unique ids', () => {
    const ids = fixtures.returns.map((orderReturn) => orderReturn.response.id)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('points to an order that exists and to an item that belongs to it', () => {
    fixtures.returns.forEach(({ response }) => {
      const order = fixtures.orders.find((candidate) => candidate.id === response.orderId)

      expect(order).toBeDefined()
      response.items.forEach((returned) => {
        const item = order?.details.items.find((candidate) => candidate.ref === returned.ref)

        expect(item).toBeDefined()
        expect(returned.quantity).toBeLessThanOrEqual(item?.quantity ?? 0)
      })
    })
  })

  it('exists for every order that is waiting for a return or was refunded', () => {
    fixtures.orders
      .filter(({ details }) => ['RETURN_REQUESTED', 'REFUNDED'].includes(details.status))
      .forEach(({ details }) => expect(details.returns.length).toBeGreaterThan(0))
  })

  it('has the refund data only when it was refunded', () => {
    fixtures.returns.forEach(({ response }) => {
      if (response.status === 'REFUNDED') {
        expect(response.refundAmount).toBeGreaterThan(0)
        expect(response.refundedAt).toBeDefined()
      } else {
        expect(response.refundAmount).toBeUndefined()
        expect(response.refundedAt).toBeUndefined()
      }
    })
  })

  it('has a reason only when it was rejected', () => {
    fixtures.returns.forEach(({ response }) =>
      expect(response.rejectionReason !== undefined).toBe(response.status === 'REJECTED')
    )
  })
})

describe('demo reviews', () => {
  it('has ids from 1 on, in the order of their dates', () => {
    const { reviews } = fixtures

    expect(reviews.map((review) => review.id)).toEqual(reviews.map((_, index) => index + 1))
    expect(reviews.map((review) => review.createdAt)).toEqual(
      [...reviews.map((review) => review.createdAt)].sort((a, b) => a - b)
    )
  })

  it('has a rating from 1 to 5', () => {
    fixtures.reviews.forEach((review) => {
      expect(review.rating).toBeGreaterThanOrEqual(1)
      expect(review.rating).toBeLessThanOrEqual(5)
    })
  })

  it('reviews only products that exist and are active, written by customers that exist', () => {
    const emails = new Set(fixtures.customers.map((customer) => customer.email))

    fixtures.reviews.forEach((review) => {
      const product = fixtures.products.find((candidate) => candidate.id === review.productId)

      expect(product?.active).toBe(true)
      expect(emails.has(review.customerEmail)).toBe(true)
    })
  })
})

describe('demo discount codes', () => {
  it('has unique codes', () => {
    const codes = fixtures.discountCodes.map((code) => code.code)

    expect(new Set(codes).size).toBe(codes.length)
  })

  it('has a percentage from 1 to 100', () => {
    fixtures.discountCodes.forEach((code) => {
      expect(code.discountPercentage).toBeGreaterThanOrEqual(1)
      expect(code.discountPercentage).toBeLessThanOrEqual(100)
    })
  })
})
