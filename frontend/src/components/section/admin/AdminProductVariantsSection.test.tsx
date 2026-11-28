import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminProductVariantsSection } from '@/components/section/admin/AdminProductVariantsSection'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { AdminProductSkuResponse } from '@/types/admin/adminProductSku'
import type { Permission } from '@/types/user'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const initialState = useAuthStore.getInitialState()

const variant = (overrides: Partial<AdminProductSkuResponse> = {}): AdminProductSkuResponse => ({
  id: 5,
  size: 'M',
  color: 'BLACK',
  stock: 4,
  weightGrams: 900,
  lengthCm: 38,
  widthCm: 30,
  heightCm: 8,
  discountPercentage: 0,
  active: true,
  ...overrides
})

const variants = [variant(), variant({ id: 6, size: 'L', color: 'WHITE', active: false })]

let calledPaths: string[]

const mockVariants = (list: AdminProductSkuResponse[] = variants) =>
  server.use(http.get(apiUrl('/api/admin/products/9/skus'), () => HttpResponse.json(list)))

const signIn = (permissions: Permission[]) => useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

const renderSection = () =>
  renderWithProviders(<AdminProductVariantsSection productId={9} productRef="JKT-01" productCategory="OUTERWEAR" />)

describe('AdminProductVariantsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    calledPaths = []
    useAuthStore.setState(initialState, true)
    signIn(['PRODUCTS_WRITE', 'STOCK_READ'])
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    mockVariants()
    server.use(
      http.get(apiUrl('/api/admin/products/9/skus/5/images'), () => HttpResponse.json([])),
      http.post(apiUrl('/api/admin/products/9/skus/:skuId/archive'), ({ request }) => {
        calledPaths.push(new URL(request.url).pathname)

        return new HttpResponse(null, { status: 204 })
      }),
      http.post(apiUrl('/api/admin/products/9/skus/:skuId/restore'), ({ request }) => {
        calledPaths.push(new URL(request.url).pathname)

        return new HttpResponse(null, { status: 204 })
      })
    )
  })

  it('shows a loading message and then the variants with their count', async () => {
    renderSection()

    expect(screen.getByRole('heading', { name: 'Variants' })).toBeInTheDocument()
    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Variants (2)' })).toBeInTheDocument()
    expect(screen.getByText('M · BLACK')).toBeInTheDocument()
    expect(screen.getByText('L · WHITE')).toBeInTheDocument()
  })

  it('says the variants could not be loaded', async () => {
    server.use(http.get(apiUrl('/api/admin/products/9/skus'), () => new HttpResponse(null, { status: 500 })))
    renderSection()

    expect(await screen.findByText('Could not load the variants')).toBeInTheDocument()
  })

  it('says there are no variants yet', async () => {
    mockVariants([])
    renderSection()

    expect(await screen.findByText('No variants yet')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Variants (0)' })).toBeInTheDocument()
  })

  describe('permissions', () => {
    it('hides the add button and the row actions without write permission', async () => {
      useAuthStore.setState(initialState, true)
      signIn(['STOCK_READ'])
      renderSection()
      await screen.findByText('M · BLACK')

      expect(screen.queryByRole('button', { name: 'Add variant' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
    })

    it('hides the stock link without permission to read stock', async () => {
      useAuthStore.setState(initialState, true)
      signIn(['PRODUCTS_WRITE'])
      renderSection()
      await screen.findByText('M · BLACK')

      expect(screen.queryByRole('link', { name: /Manage/ })).not.toBeInTheDocument()
    })

    it('links to the stock of the product with permission to read it', async () => {
      renderSection()

      expect(await screen.findAllByRole('link', { name: /Manage/ })).toHaveLength(2)
      expect(screen.getAllByRole('link', { name: /Manage/ })[0]).toHaveAttribute('href', '/admin/stock?q=JKT-01')
    })
  })

  describe('dialogs', () => {
    it('opens the form to add a variant and closes it', async () => {
      renderSection()

      await userEvent.click(await screen.findByRole('button', { name: 'Add variant' }))
      expect(screen.getByRole('heading', { name: 'Add variant' })).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByRole('heading', { name: 'Add variant' })).not.toBeInTheDocument()
    })

    it('opens the form to edit the chosen variant', async () => {
      renderSection()
      await screen.findByText('M · BLACK')

      await userEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0])

      expect(screen.getByRole('heading', { name: 'Edit variant' })).toBeInTheDocument()
      expect(screen.getByLabelText('Weight (g)')).toHaveValue(900)
    })

    it('opens the images of the chosen variant', async () => {
      renderSection()
      await screen.findByText('M · BLACK')

      await userEvent.click(screen.getAllByRole('button', { name: 'Images' })[0])

      expect(screen.getByRole('heading', { name: 'M · BLACK' })).toBeInTheDocument()
    })
  })

  describe('archiving and restoring', () => {
    it('archives an active variant and confirms', async () => {
      renderSection()
      await screen.findByText('M · BLACK')

      await userEvent.click(screen.getByRole('button', { name: 'Archive' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Variant archived'))
      expect(calledPaths).toEqual(['/api/admin/products/9/skus/5/archive'])
    })

    it('restores an archived variant and confirms', async () => {
      renderSection()
      await screen.findByText('L · WHITE')

      await userEvent.click(screen.getByRole('button', { name: 'Restore' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Variant restored'))
      expect(calledPaths).toEqual(['/api/admin/products/9/skus/6/restore'])
    })

    it('shows the server message when it cannot archive', async () => {
      server.use(
        http.post(apiUrl('/api/admin/products/9/skus/5/archive'), () =>
          HttpResponse.json({ message: 'The last variant cannot be archived' }, { status: 409 })
        )
      )
      renderSection()
      await screen.findByText('M · BLACK')

      await userEvent.click(screen.getByRole('button', { name: 'Archive' }))

      expect(await screen.findByText('The last variant cannot be archived')).toBeInTheDocument()
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('shows a generic message when it cannot restore and the server says nothing', async () => {
      server.use(
        http.post(apiUrl('/api/admin/products/9/skus/6/restore'), () => new HttpResponse(null, { status: 500 }))
      )
      renderSection()
      await screen.findByText('L · WHITE')

      await userEvent.click(screen.getByRole('button', { name: 'Restore' }))

      expect(await screen.findByText('Could not restore the variant')).toBeInTheDocument()
    })

    it('clears the previous error when it tries again', async () => {
      server.use(
        http.post(
          apiUrl('/api/admin/products/9/skus/5/archive'),
          () => HttpResponse.json({ message: 'Try again later' }, { status: 409 }),
          { once: true }
        )
      )
      renderSection()
      await screen.findByText('M · BLACK')
      await userEvent.click(screen.getByRole('button', { name: 'Archive' }))
      await screen.findByText('Try again later')

      await userEvent.click(screen.getByRole('button', { name: 'Archive' }))

      await waitFor(() => expect(screen.queryByText('Try again later')).not.toBeInTheDocument())
    })
  })
})
