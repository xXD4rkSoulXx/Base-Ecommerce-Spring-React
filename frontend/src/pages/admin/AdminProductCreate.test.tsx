import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminProductCreate } from '@/pages/admin/AdminProductCreate'
import type { AdminProductRequest } from '@/types/admin/adminProduct'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const REQUEST: AdminProductRequest = {
  ref: 'REF-9',
  name: 'Rain Jacket',
  description: 'Waterproof',
  price: 100,
  discountPercentage: 0,
  category: 'OUTERWEAR'
}

vi.mock('@/components/form/admin/AdminProductForm', () => ({
  AdminProductForm: ({
    submitLabel,
    isPending,
    error,
    onSubmit
  }: {
    submitLabel: string
    isPending: boolean
    error: string | null
    onSubmit: (request: AdminProductRequest) => void
  }) => (
    <div>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={isPending} onClick={() => onSubmit(REQUEST)}>
        {submitLabel}
      </button>
    </div>
  )
}))

const LocationProbe = () => <p data-testid="location">{useLocation().pathname}</p>

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/admin/products/new" element={<AdminProductCreate />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    ['/admin/products/new']
  )

describe('AdminProductCreate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the title, the way back and the form', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: 'New product' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Products/ })).toHaveAttribute('href', '/admin/products')
    expect(screen.getByRole('button', { name: 'Create product' })).toBeEnabled()
  })

  it('creates the product, tells the user and opens its page', async () => {
    let body: unknown
    server.use(
      http.post(apiUrl('/api/admin/products'), async ({ request }) => {
        body = await request.json()

        return HttpResponse.json({ ...REQUEST, id: 12, active: true }, { status: 201 })
      })
    )
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByTestId('location')).toHaveTextContent('/admin/products/12')
    expect(body).toEqual(REQUEST)
    expect(toast.success).toHaveBeenCalledWith('Product created')
  })

  it('shows the message the server sends and stays on the page', async () => {
    server.use(
      http.post(apiUrl('/api/admin/products'), () =>
        HttpResponse.json({ message: 'Reference already exists' }, { status: 409 })
      )
    )
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Reference already exists')
    expect(screen.queryByTestId('location')).not.toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows a default message when the server sends none', async () => {
    server.use(http.post(apiUrl('/api/admin/products'), () => new HttpResponse(null, { status: 500 })))
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not create the product')
  })

  it('clears the previous error when it tries again', async () => {
    server.use(http.post(apiUrl('/api/admin/products'), () => new HttpResponse(null, { status: 500 })))
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Create product' }))
    await screen.findByRole('alert')

    server.use(http.post(apiUrl('/api/admin/products'), () => HttpResponse.json({ ...REQUEST, id: 12, active: true })))
    await userEvent.click(screen.getByRole('button', { name: 'Create product' }))

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })
})
