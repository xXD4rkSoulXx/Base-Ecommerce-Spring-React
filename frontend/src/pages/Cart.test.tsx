import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { Cart } from '@/pages/Cart'
import { useAuthStore } from '@/store/useAuthStore'
import { useCartStore } from '@/store/useCartStore'
import { buildGuestCartItem, buildUser } from '@/test/builders'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const initialAuthState = useAuthStore.getInitialState()
const initialCartState = useCartStore.getInitialState()

interface Call {
  method: string
  path: string
  body: unknown
}

let calls: Call[]

const jacket = buildGuestCartItem({
  productSkuId: 1,
  productId: 1,
  productName: 'Rain Jacket',
  price: 100,
  discountPercentage: 20,
  quantity: 2
})
const shoe = buildGuestCartItem({
  productSkuId: 2,
  productId: 2,
  productName: 'Trail Shoe',
  price: 50,
  discountPercentage: 0,
  quantity: 1
})
const sold = buildGuestCartItem({
  productSkuId: 3,
  productId: 3,
  productName: 'Old Cap',
  price: 999,
  quantity: 1,
  available: false
})

const addToGuestCart = (...items: ReturnType<typeof buildGuestCartItem>[]) =>
  items.forEach((item) => useCartStore.getState().addToCart(item))

const mockServerCart = (cart: object) =>
  server.use(
    http.all(`${apiUrl('/api/cart')}*`, async ({ request }) => {
      if (request.method !== 'GET') {
        calls.push({
          method: request.method,
          path: new URL(request.url).pathname,
          body: await request
            .clone()
            .json()
            .catch(() => undefined)
        })
      }

      return HttpResponse.json(cart)
    })
  )

const summaryValue = (label: string) => screen.getByText(label).nextElementSibling?.textContent?.replace(/\s/g, ' ')

const renderPage = () => renderWithProviders(<Cart />)

describe('Cart as a guest', () => {
  beforeEach(() => {
    useAuthStore.setState(initialAuthState, true)
    useCartStore.setState(initialCartState, true)
    localStorage.clear()
  })

  it('invites the user to the shop when the cart is empty', () => {
    renderPage()

    expect(screen.getByText('No objects in transit. Browse the archive to begin.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Enter Archive' })).toHaveAttribute('href', '/shop')
    expect(screen.queryByRole('button', { name: /Clear all/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Summary')).not.toBeInTheDocument()
  })

  it('lists the items and sums them up', () => {
    addToGuestCart(jacket, shoe)
    renderPage()

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('Trail Shoe')).toBeInTheDocument()
    expect(summaryValue('Subtotal')).toBe(priceText(210))
    expect(summaryValue('Total')).toBe(priceText(210))
    expect(screen.queryByText(/^Discount/)).not.toBeInTheDocument()
  })

  it('offers the checkout and the way back to the shop', () => {
    addToGuestCart(jacket)
    renderPage()

    expect(screen.getByRole('link', { name: 'Proceed to Checkout' })).toHaveAttribute('href', '/checkout')
    expect(screen.getByRole('link', { name: '← Continue Shopping' })).toHaveAttribute('href', '/shop')
  })

  it('changes a quantity and updates the totals', async () => {
    addToGuestCart(jacket, shoe)
    renderPage()

    await userEvent.click(screen.getAllByRole('button', { name: 'Increase quantity' })[0])

    expect(useCartStore.getState().items[0].quantity).toBe(3)
    expect(summaryValue('Total')).toBe(priceText(290))
  })

  it('removes one item', async () => {
    addToGuestCart(jacket, shoe)
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Remove Rain Jacket from the cart' }))

    expect(screen.queryByText('Rain Jacket')).not.toBeInTheDocument()
    expect(useCartStore.getState().items).toHaveLength(1)
    expect(summaryValue('Total')).toBe(priceText(50))
  })

  it('clears the whole cart and shows the empty state', async () => {
    addToGuestCart(jacket, shoe)
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: /Clear all/ }))

    expect(useCartStore.getState().items).toEqual([])
    expect(screen.getByText('No objects in transit. Browse the archive to begin.')).toBeInTheDocument()
  })

  describe('with unavailable items', () => {
    it('warns, blocks the checkout and leaves them out of the total', () => {
      addToGuestCart(shoe, sold)
      renderPage()

      expect(
        screen.getByText('Some items are no longer available. Remove them from your cart to continue to checkout.')
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Remove unavailable items' })).toBeDisabled()
      expect(screen.queryByRole('link', { name: 'Proceed to Checkout' })).not.toBeInTheDocument()
      expect(summaryValue('Total')).toBe(priceText(50))
    })

    it('allows the checkout again once they are removed', async () => {
      addToGuestCart(shoe, sold)
      renderPage()

      await userEvent.click(screen.getByRole('button', { name: 'Remove Old Cap from the cart' }))

      expect(screen.getByRole('link', { name: 'Proceed to Checkout' })).toBeInTheDocument()
      expect(screen.queryByText(/no longer available/)).not.toBeInTheDocument()
    })
  })
})

describe('Cart when signed in', () => {
  const serverJacket = { ...jacket, id: 1 }
  const serverShoe = { ...shoe, id: 2 }

  beforeEach(() => {
    calls = []
    useAuthStore.setState(initialAuthState, true)
    useCartStore.setState(initialCartState, true)
    localStorage.clear()
    useAuthStore.getState().setAuth(buildUser(), 'token')
  })

  it('shows the server cart with the discount code', async () => {
    mockServerCart({ items: [serverJacket, serverShoe], discountCode: 'SAVE10', discountPercentage: 10 })
    renderPage()

    expect(await screen.findByText('Rain Jacket')).toBeInTheDocument()
    expect(summaryValue('Subtotal')).toBe(priceText(210))
    expect(summaryValue('Discount (SAVE10)')).toBe(`-${priceText(21)}`)
    expect(summaryValue('Total')).toBe(priceText(189))
  })

  it('shows the empty state when the server cart is empty', async () => {
    mockServerCart({ items: [], discountPercentage: 0 })
    renderPage()

    expect(await screen.findByText('No objects in transit. Browse the archive to begin.')).toBeInTheDocument()
  })

  it('asks the server to change a quantity', async () => {
    mockServerCart({ items: [serverJacket], discountPercentage: 0 })
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Increase quantity' }))

    await waitFor(() => expect(calls).toContainEqual({ method: 'PUT', path: '/api/cart/1', body: { quantity: 3 } }))
  })

  it('asks the server to remove an item', async () => {
    mockServerCart({ items: [serverJacket], discountPercentage: 0 })
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Rain Jacket from the cart' }))

    await waitFor(() => expect(calls).toContainEqual({ method: 'DELETE', path: '/api/cart/1', body: undefined }))
  })

  it('asks the server to clear the cart', async () => {
    mockServerCart({ items: [serverJacket], discountPercentage: 0 })
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: /Clear all/ }))

    await waitFor(() => expect(calls).toContainEqual({ method: 'DELETE', path: '/api/cart', body: undefined }))
  })
})
