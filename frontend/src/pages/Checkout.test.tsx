import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Checkout } from '@/pages/Checkout'
import { useAuthStore } from '@/store/useAuthStore'
import { useCartStore } from '@/store/useCartStore'
import { buildGuestCartItem } from '@/test/builders'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const initialAuthState = useAuthStore.getInitialState()
const initialCartState = useCartStore.getInitialState()

const RATES = [
  { rateId: 'rate-1', carrier: 'DHL', service: 'Express', amount: 5.9, currency: 'EUR', estimatedDays: '2-3 days' },
  { rateId: 'rate-2', carrier: 'UPS', service: 'Standard', amount: 12.5, currency: 'EUR', estimatedDays: '4-6 days' }
]

const ADDRESS_REQUEST = {
  recipientName: 'Ana Costa',
  addressLine1: 'Rua A 1',
  city: 'Lisboa',
  postalCode: '1000-001',
  country: 'PT',
  phone: '+351912345678'
}

let rateBodies: unknown[]
let sessionBodies: unknown[]
let assign: ReturnType<typeof vi.fn>

const mockRates = (rates: object[] = RATES, status = 200) =>
  server.use(
    http.post(apiUrl('/api/checkout/shipping-rates'), async ({ request }) => {
      rateBodies.push(await request.json())

      return status === 200 ? HttpResponse.json(rates) : new HttpResponse(null, { status })
    })
  )

const mockSession = (status = 200) =>
  server.use(
    http.post(apiUrl('/api/checkout/session'), async ({ request }) => {
      sessionBodies.push(await request.json())

      return status === 200
        ? HttpResponse.json({ url: 'https://stripe.test/pay/1' })
        : new HttpResponse(null, { status })
    })
  )

const renderPage = () => renderWithProviders(<Checkout />, ['/checkout'])

const fillAddress = async (overrides: { postalCode?: string; phone?: string } = {}) => {
  await userEvent.type(screen.getByLabelText('Full Name'), 'Ana Costa')
  await userEvent.type(screen.getByLabelText('Phone'), overrides.phone ?? '912345678')
  await userEvent.type(screen.getByLabelText('Address Line 1'), 'Rua A 1')
  await userEvent.type(screen.getByLabelText('City'), 'Lisboa')
  await userEvent.type(screen.getByLabelText('Postal Code'), overrides.postalCode ?? '1000-001')
}

const goToShipping = async () => {
  await fillAddress()
  await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))
  await screen.findByRole('radio', { name: /DHL/ })
}

const goToReview = async () => {
  await goToShipping()
  await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))
  await screen.findByRole('button', { name: 'Pay with Stripe →' })
}

const summaryLine = (label: string) => within(screen.getByRole('complementary')).getByText(label).nextElementSibling

const currentStep = () => screen.getByRole('listitem', { current: 'step' })

describe('Checkout', () => {
  beforeEach(() => {
    rateBodies = []
    sessionBodies = []
    assign = vi.fn()
    vi.stubGlobal('location', { assign })
    localStorage.clear()
    useAuthStore.setState(initialAuthState, true)
    useCartStore.setState(initialCartState, true)
    useCartStore.getState().addToCart(buildGuestCartItem({ productSkuId: 1, price: 100, quantity: 1 }))
    mockRates()
    mockSession()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('when it cannot continue', () => {
    it('says the cart is empty and sends the customer to the shop', () => {
      useCartStore.setState(initialCartState, true)
      renderPage()

      expect(screen.getByRole('heading', { name: 'Cart empty' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Enter Archive' })).toHaveAttribute('href', '/shop')
    })

    it('says some items are unavailable and sends the customer back to the cart', () => {
      useCartStore.getState().addToCart(buildGuestCartItem({ productSkuId: 2, available: false }))
      renderPage()

      expect(screen.getByRole('heading', { name: 'Items unavailable' })).toBeInTheDocument()
      expect(screen.getByText(/no longer available/)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Back to cart' })).toHaveAttribute('href', '/cart')
    })
  })

  describe('address step', () => {
    it('starts on the address, with the order summary and no shipping cost yet', () => {
      renderPage()

      expect(currentStep()).toHaveTextContent('Address')
      expect(screen.getByLabelText('Full Name')).toBeInTheDocument()
      expect(screen.getByLabelText('Country')).toHaveValue('PT')
      expect(summaryLine('Shipping')).toHaveTextContent('Next step')
      expect(summaryLine('Subtotal')).toHaveTextContent(priceText(100))
    })

    it('shows what is missing and asks for nothing when the form is empty', async () => {
      renderPage()

      await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))

      expect(await screen.findByText('Recipient name is required')).toBeInTheDocument()
      expect(screen.getByText('Address line 1 is required')).toBeInTheDocument()
      expect(screen.getByText('City is required')).toBeInTheDocument()
      expect(screen.getByText('Postal code is required')).toBeInTheDocument()
      expect(screen.getByText('Phone is required')).toBeInTheDocument()
      expect(rateBodies).toEqual([])
    })

    it('rejects a postal code that is not valid for the country', async () => {
      renderPage()
      await fillAddress({ postalCode: '123' })

      await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))

      expect(await screen.findByText('Enter a valid postal code for this country')).toBeInTheDocument()
      expect(rateBodies).toEqual([])
    })

    it('rejects a phone number that is not valid', async () => {
      renderPage()
      await fillAddress({ phone: '123' })

      await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))

      expect(await screen.findByText('Enter a valid phone number')).toBeInTheDocument()
      expect(rateBodies).toEqual([])
    })

    it('asks for the shipping rates with the international phone and moves to the shipping step', async () => {
      renderPage()

      await goToShipping()

      expect(rateBodies).toEqual([ADDRESS_REQUEST])
      expect(currentStep()).toHaveTextContent('Shipping')
    })

    it('makes the dial code follow the country until the customer chooses one', async () => {
      renderPage()

      await userEvent.selectOptions(screen.getByLabelText('Country'), 'US')

      expect(screen.getByLabelText('Dial Code')).toHaveValue('US')
    })

    it('keeps the dial code the customer chose when the country changes', async () => {
      renderPage()

      await userEvent.selectOptions(screen.getByLabelText('Dial Code'), 'ES')
      await userEvent.selectOptions(screen.getByLabelText('Country'), 'US')

      expect(screen.getByLabelText('Dial Code')).toHaveValue('ES')
    })

    it('shows the message of the server when the rates cannot be loaded', async () => {
      mockRates(RATES, 500)
      renderPage()
      await fillAddress()

      await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not load shipping rates')
      expect(currentStep()).toHaveTextContent('Address')
    })

    it('blocks the button while it looks for rates', async () => {
      server.use(
        http.post(apiUrl('/api/checkout/shipping-rates'), async () => {
          await delay(100)

          return HttpResponse.json(RATES)
        })
      )
      renderPage()
      await fillAddress()

      await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))

      expect(screen.getByRole('button', { name: 'Finding rates...' })).toBeDisabled()
      await screen.findByRole('radio', { name: /DHL/ })
    })
  })

  describe('shipping step', () => {
    it('lists the rates with the first one chosen and adds its price to the total', async () => {
      renderPage()

      await goToShipping()

      expect(screen.getByRole('radio', { name: /DHL/ })).toBeChecked()
      expect(screen.getByRole('radio', { name: /UPS/ })).not.toBeChecked()
      expect(summaryLine('Shipping')).toHaveTextContent(priceText(5.9))
      expect(screen.getByText('Total before tax').nextElementSibling).toHaveTextContent(priceText(105.9))
    })

    it('updates the total when another rate is chosen', async () => {
      renderPage()
      await goToShipping()

      await userEvent.click(screen.getByRole('radio', { name: /UPS/ }))

      expect(summaryLine('Shipping')).toHaveTextContent(priceText(12.5))
      expect(screen.getByText('Total before tax').nextElementSibling).toHaveTextContent(priceText(112.5))
    })

    it('does not let the customer continue when there are no rates', async () => {
      mockRates([])
      renderPage()
      await fillAddress()

      await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))

      await waitFor(() => expect(currentStep()).toHaveTextContent('Shipping'))
      expect(screen.getByRole('button', { name: 'Continue →' })).toBeDisabled()
    })

    it('goes back to the address with what was typed', async () => {
      renderPage()
      await goToShipping()

      await userEvent.click(screen.getByRole('button', { name: '← Back' }))

      expect(currentStep()).toHaveTextContent('Address')
      expect(screen.getByLabelText('Full Name')).toHaveValue('Ana Costa')
      expect(screen.getByLabelText('City')).toHaveValue('Lisboa')
    })
  })

  describe('review and payment', () => {
    it('shows the address, the shipping method and that the payment is on Stripe', async () => {
      renderPage()

      await goToReview()

      expect(currentStep()).toHaveTextContent('Review')
      expect(screen.getByText('Ana Costa')).toBeInTheDocument()
      expect(screen.getByText('Rua A 1')).toBeInTheDocument()
      expect(screen.getByText(/1000-001 Lisboa/)).toBeInTheDocument()
      expect(screen.getByText('+351912345678')).toBeInTheDocument()
      expect(screen.getByText(/DHL · Express/)).toBeInTheDocument()
      expect(screen.getByText(/complete the payment securely on Stripe/)).toBeInTheDocument()
    })

    it('creates the payment session with the address and the chosen rate and sends the browser to Stripe', async () => {
      renderPage()
      await goToShipping()
      await userEvent.click(screen.getByRole('radio', { name: /UPS/ }))
      await userEvent.click(screen.getByRole('button', { name: 'Continue →' }))

      await userEvent.click(await screen.findByRole('button', { name: 'Pay with Stripe →' }))

      await waitFor(() => expect(assign).toHaveBeenCalledExactlyOnceWith('https://stripe.test/pay/1'))
      expect(sessionBodies).toEqual([{ address: ADDRESS_REQUEST, rateId: 'rate-2' }])
    })

    it('blocks the buttons while it redirects', async () => {
      server.use(
        http.post(apiUrl('/api/checkout/session'), async () => {
          await delay(100)

          return HttpResponse.json({ url: 'https://stripe.test/pay/1' })
        })
      )
      renderPage()
      await goToReview()

      await userEvent.click(screen.getByRole('button', { name: 'Pay with Stripe →' }))

      expect(screen.getByRole('button', { name: 'Redirecting...' })).toBeDisabled()
      expect(screen.getByRole('button', { name: '← Back' })).toBeDisabled()
      await waitFor(() => expect(assign).toHaveBeenCalledOnce())
    })

    it('shows an error and does not redirect when the payment cannot start', async () => {
      mockSession(500)
      renderPage()
      await goToReview()

      await userEvent.click(screen.getByRole('button', { name: 'Pay with Stripe →' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not start the payment')
      expect(assign).not.toHaveBeenCalled()
      expect(screen.getByRole('button', { name: 'Pay with Stripe →' })).toBeEnabled()
    })

    it('goes back to the shipping step', async () => {
      renderPage()
      await goToReview()

      await userEvent.click(screen.getByRole('button', { name: '← Back' }))

      expect(currentStep()).toHaveTextContent('Shipping')
      expect(screen.getByRole('radio', { name: /DHL/ })).toBeChecked()
    })
  })
})
