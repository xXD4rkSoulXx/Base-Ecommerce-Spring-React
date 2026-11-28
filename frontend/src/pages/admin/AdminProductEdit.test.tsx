import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminProductEdit } from '@/pages/admin/AdminProductEdit'
import { useAuthStore } from '@/store/useAuthStore'
import type { AdminProductDetailsResponse, AdminProductRequest } from '@/types/admin/adminProduct'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const REQUEST: AdminProductRequest = {
  ref: 'REF-1',
  name: 'Rain Jacket Pro',
  description: 'Waterproof',
  price: 120,
  discountPercentage: 0,
  category: 'OUTERWEAR'
}

vi.mock('@/components/form/admin/AdminProductForm', () => ({
  AdminProductForm: ({
    submitLabel,
    error,
    disabled,
    onSubmit
  }: {
    submitLabel: string
    error: string | null
    disabled?: boolean
    onSubmit: (request: AdminProductRequest) => void
  }) => (
    <div>
      <p>{disabled ? 'Form read-only' : 'Form editable'}</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" onClick={() => onSubmit(REQUEST)}>
        {submitLabel}
      </button>
    </div>
  )
}))

vi.mock('@/components/section/admin/AdminProductVariantsSection', () => ({
  AdminProductVariantsSection: ({
    productId,
    productRef,
    productCategory
  }: {
    productId: number
    productRef: string
    productCategory: string
  }) => <p>{`Variants of ${productId} ${productRef} ${productCategory}`}</p>
}))

const initialAuthState = useAuthStore.getInitialState()

const buildProductDetails = (overrides: Partial<AdminProductDetailsResponse> = {}): AdminProductDetailsResponse => ({
  id: 5,
  ref: 'REF-1',
  name: 'Rain Jacket',
  description: 'Waterproof',
  price: 100,
  discountPercentage: 0,
  category: 'OUTERWEAR',
  active: true,
  ...overrides
})

let calls: { method: string; path: string; body: unknown }[]

const mockProduct = (product = buildProductDetails()) =>
  server.use(http.get(apiUrl('/api/admin/products/5'), () => HttpResponse.json(product)))

const mockWrite = (method: 'post' | 'put', path: string, status = 204, body?: object) =>
  server.use(
    http[method](apiUrl(path), async ({ request }) => {
      calls.push({
        method: request.method,
        path: new URL(request.url).pathname,
        body: await request.json().catch(() => undefined)
      })

      return body ? HttpResponse.json(body, { status }) : new HttpResponse(null, { status })
    })
  )

const signIn = (permissions: ReturnType<typeof buildUser>['permissions'] = ['PRODUCTS_WRITE']) =>
  useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/admin/products/:id" element={<AdminProductEdit />} />
    </Routes>,
    ['/admin/products/5']
  )

describe('AdminProductEdit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    calls = []
    useAuthStore.setState(initialAuthState, true)
  })

  describe('loading', () => {
    it('shows a loading message and then the product and its variants', async () => {
      mockProduct()
      renderPage()

      expect(screen.getByText('Loading...')).toBeInTheDocument()
      expect(await screen.findByRole('heading', { level: 1, name: 'Rain Jacket' })).toBeInTheDocument()
      expect(screen.getByText('Variants of 5 REF-1 OUTERWEAR')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /Products/ })).toHaveAttribute('href', '/admin/products')
    })

    it('says the product could not be loaded', async () => {
      server.use(http.get(apiUrl('/api/admin/products/5'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      expect(await screen.findByText('Could not load the product')).toBeInTheDocument()
      expect(screen.queryByText(/Variants of/)).not.toBeInTheDocument()
    })

    it('flags an archived product', async () => {
      mockProduct(buildProductDetails({ active: false }))
      renderPage()

      expect(await screen.findByText('Archived · hidden from the shop')).toBeInTheDocument()
    })

    it('does not flag an active product', async () => {
      mockProduct()
      renderPage()

      await screen.findByText('Variants of 5 REF-1 OUTERWEAR')

      expect(screen.queryByText('Archived · hidden from the shop')).not.toBeInTheDocument()
    })
  })

  describe('permission', () => {
    it('makes the form read-only and offers no archive without permission to edit', async () => {
      signIn([])
      mockProduct()
      renderPage()

      expect(await screen.findByText('Form read-only')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Archive product' })).not.toBeInTheDocument()
    })

    it('makes the form editable with permission to edit', async () => {
      signIn()
      mockProduct()
      renderPage()

      expect(await screen.findByText('Form editable')).toBeInTheDocument()
    })
  })

  describe('saving', () => {
    it('sends the form data and tells the user', async () => {
      signIn()
      mockProduct()
      mockWrite('put', '/api/admin/products/5', 200, buildProductDetails({ name: 'Rain Jacket Pro' }))
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Save changes' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Product updated'))
      expect(calls).toContainEqual({ method: 'PUT', path: '/api/admin/products/5', body: REQUEST })
    })

    it('shows the message the server sends when it refuses', async () => {
      signIn()
      mockProduct()
      mockWrite('put', '/api/admin/products/5', 409, { message: 'Reference already exists' })
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Save changes' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Reference already exists')
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('shows a default message when the server sends none', async () => {
      signIn()
      mockProduct()
      mockWrite('put', '/api/admin/products/5', 500)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Save changes' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not update the product')
    })
  })

  describe('archiving and restoring', () => {
    it('archives an active product and tells the user', async () => {
      signIn()
      mockProduct()
      mockWrite('post', '/api/admin/products/5/archive')
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Archive product' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Product archived'))
      expect(calls).toContainEqual({ method: 'POST', path: '/api/admin/products/5/archive', body: undefined })
    })

    it('shows a default message when archiving fails', async () => {
      signIn()
      mockProduct()
      mockWrite('post', '/api/admin/products/5/archive', 500)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Archive product' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not archive the product')
    })

    it('restores an archived product and tells the user', async () => {
      signIn()
      mockProduct(buildProductDetails({ active: false }))
      mockWrite('post', '/api/admin/products/5/restore')
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Restore product' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Product restored'))
      expect(screen.queryByRole('button', { name: 'Archive product' })).not.toBeInTheDocument()
    })

    it('shows the message the server sends when restoring is refused', async () => {
      signIn()
      mockProduct(buildProductDetails({ active: false }))
      mockWrite('post', '/api/admin/products/5/restore', 409, { message: 'Reference taken by another product' })
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Restore product' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Reference taken by another product')
    })
  })
})
