import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { CheckoutSummarySection } from '@/components/section/CheckoutSummarySection'
import { useAuthStore } from '@/store/useAuthStore'
import { useCartStore } from '@/store/useCartStore'
import { buildGuestCartItem, buildUser } from '@/test/builders'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const initialAuthState = useAuthStore.getInitialState()
const initialCartState = useCartStore.getInitialState()

const jacket = buildGuestCartItem({
  productSkuId: 1,
  productName: 'Rain Jacket',
  price: 100,
  quantity: 2,
  cover: '/img/jacket.webp'
})
const hat = buildGuestCartItem({
  productSkuId: 2,
  productName: 'Wool Hat',
  price: 50,
  quantity: 1,
  size: 'ONE_SIZE',
  cover: '/img/hat.webp'
})
const scarf = buildGuestCartItem({ productSkuId: 3, productName: 'Scarf', price: 999, available: false })

let requests: { method: string; path: string; body: unknown }[]

const mockCart = (cart: object) =>
  server.use(
    http.get(apiUrl('/api/cart'), () => HttpResponse.json(cart)),
    http.post(apiUrl('/api/cart/discount'), async ({ request }) => {
      requests.push({ method: 'POST', path: '/api/cart/discount', body: await request.json() })

      return HttpResponse.json(cart)
    }),
    http.delete(apiUrl('/api/cart/discount'), () => {
      requests.push({ method: 'DELETE', path: '/api/cart/discount', body: undefined })

      return HttpResponse.json(cart)
    })
  )

const serverCart = (extra: object = {}) => ({
  items: [jacket, hat].map((item, index) => ({ ...item, id: index + 1 })),
  discountPercentage: 0,
  ...extra
})

const signIn = () => useAuthStore.getState().setAuth(buildUser(), 'token')

const renderSection = (shippingAmount?: number) =>
  renderWithProviders(<CheckoutSummarySection shippingAmount={shippingAmount} />)

const valueOf = (label: string) => screen.getByText(label).nextElementSibling?.textContent?.replace(/\s/g, ' ')

describe('CheckoutSummarySection', () => {
  beforeEach(() => {
    requests = []
    useAuthStore.setState(initialAuthState, true)
    useCartStore.setState(initialCartState, true)
    localStorage.clear()
  })

  describe('as a guest', () => {
    beforeEach(() => {
      useCartStore.setState({ items: [jacket, hat, scarf] })
    })

    it('lists the items with the picture, the size, the quantity and the line total', () => {
      renderSection()

      expect(screen.getByRole('img', { name: 'Rain Jacket' })).toHaveAttribute('src', '/img/jacket.webp')
      expect(screen.getByText('M · Qty 2')).toBeInTheDocument()
      expect(screen.getByText('One size · Qty 1')).toBeInTheDocument()
      expect(screen.getByText(priceText(200))).toBeInTheDocument()
      expect(screen.getByText(priceText(50))).toBeInTheDocument()
    })

    it('does not count unavailable items in the subtotal', () => {
      renderSection()

      expect(valueOf('Subtotal')).toBe(priceText(250))
    })

    it('says the shipping comes in the next step and the taxes at payment', () => {
      renderSection()

      expect(valueOf('Shipping')).toBe('Next step')
      expect(valueOf('Taxes')).toBe('At payment')
    })

    it('totals the items alone when there is no shipping yet', () => {
      renderSection()

      expect(valueOf('Total before tax')).toBe(priceText(250))
    })

    it('adds the shipping to the total', () => {
      renderSection(5)

      expect(valueOf('Shipping')).toBe(priceText(5))
      expect(valueOf('Total before tax')).toBe(priceText(255))
    })

    it('shows the form to apply a code and does nothing when it is used', async () => {
      renderSection()

      await userEvent.type(screen.getByLabelText('Promo code'), 'SAVE10')
      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

      expect(requests).toEqual([])
    })
  })

  describe('signed in', () => {
    beforeEach(() => {
      signIn()
    })

    it('shows the cart of the server', async () => {
      mockCart(serverCart())
      renderSection()

      expect(await screen.findByText('Rain Jacket')).toBeInTheDocument()
      expect(valueOf('Subtotal')).toBe(priceText(250))
    })

    it('shows the form to apply a code when there is none', async () => {
      mockCart(serverCart())
      renderSection()

      expect(await screen.findByLabelText('Promo code')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
      expect(screen.queryByText(/^Discount \(/)).not.toBeInTheDocument()
    })

    it('sends the code that was typed', async () => {
      mockCart(serverCart())
      renderSection()

      await userEvent.type(await screen.findByLabelText('Promo code'), 'SAVE10')
      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

      await waitFor(() =>
        expect(requests).toEqual([{ method: 'POST', path: '/api/cart/discount', body: { code: 'SAVE10' } }])
      )
    })

    it('shows the message of the server when the code is refused', async () => {
      mockCart(serverCart())
      server.use(
        http.post(apiUrl('/api/cart/discount'), () =>
          HttpResponse.json({ message: 'This code has expired' }, { status: 400 })
        )
      )
      renderSection()

      await userEvent.type(await screen.findByLabelText('Promo code'), 'OLD')
      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('This code has expired')
    })

    it('shows the applied code, the discount and the new total', async () => {
      mockCart(serverCart({ discountCode: 'SAVE10', discountPercentage: 10 }))
      renderSection(5)

      expect(await screen.findByText('Discount (SAVE10)')).toBeInTheDocument()
      expect(valueOf('Discount (SAVE10)')).toBe(`-${priceText(25)}`)
      expect(valueOf('Total before tax')).toBe(priceText(230))
    })

    it('replaces the form with the applied code and lets the customer remove it', async () => {
      mockCart(serverCart({ discountCode: 'SAVE10', discountPercentage: 10 }))
      renderSection()

      expect(await screen.findByText('SAVE10')).toBeInTheDocument()
      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Remove' }))

      await waitFor(() => expect(requests).toEqual([{ method: 'DELETE', path: '/api/cart/discount', body: undefined }]))
    })
  })
})
