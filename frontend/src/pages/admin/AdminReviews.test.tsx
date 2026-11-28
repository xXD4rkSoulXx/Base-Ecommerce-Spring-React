import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminReviews } from '@/pages/admin/AdminReviews'
import { useAuthStore } from '@/store/useAuthStore'
import type { AdminReviewResponse } from '@/types/admin/adminReview'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const initialAuthState = useAuthStore.getInitialState()

const buildReview = (overrides: Partial<AdminReviewResponse> = {}): AdminReviewResponse => ({
  id: 5,
  productId: 9,
  productName: 'Rain Jacket',
  productRef: 'REF-1',
  customerName: 'Ana Costa',
  customerEmail: 'ana@mail.com',
  rating: 4,
  title: 'Great fit',
  description: 'Keeps the rain out.',
  hidden: false,
  createdAt: '2026-03-10T12:00:00Z',
  ...overrides
})

const reviews = [
  buildReview(),
  buildReview({ id: 6, productName: 'Trail Shoe', title: 'Too tight', hidden: true, rating: 2 })
]

let params: Record<string, string>[]
let posts: string[]

const mockList = (content: AdminReviewResponse[] = reviews, totalPages = 1) =>
  server.use(
    http.get(apiUrl('/api/admin/reviews'), ({ request }) => {
      params.push(Object.fromEntries(new URL(request.url).searchParams))

      return HttpResponse.json({
        content,
        page: 0,
        size: 10,
        totalElements: content.length,
        totalPages,
        first: true,
        last: totalPages <= 1
      })
    })
  )

const mockPost = (path: string, status = 204, body?: object) =>
  server.use(
    http.post(apiUrl(path), ({ request }) => {
      posts.push(new URL(request.url).pathname)

      return body ? HttpResponse.json(body, { status }) : new HttpResponse(null, { status })
    })
  )

const signIn = (permissions: ReturnType<typeof buildUser>['permissions'] = ['REVIEWS_WRITE']) =>
  useAuthStore.getState().setAuth(buildUser({ permissions }), 'token')

const renderPage = (entry = '/admin/reviews') => renderWithProviders(<AdminReviews />, [entry])

const rowOf = async (text: string) => within((await screen.findByText(text)).closest('tr') as HTMLElement)

describe('AdminReviews', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    params = []
    posts = []
    useAuthStore.setState(initialAuthState, true)
  })

  describe('listing', () => {
    it('shows a loading message and then the reviews with their count', async () => {
      mockList()
      renderPage()

      expect(screen.getByText('Loading...')).toBeInTheDocument()
      expect(await screen.findByRole('heading', { level: 1, name: 'Reviews (2)' })).toBeInTheDocument()
      expect(screen.getByText(/Hidden reviews disappear from the shop/)).toBeInTheDocument()
    })

    it('shows the product, the customer, the review and the status of each one', async () => {
      mockList()
      renderPage()

      const visible = await rowOf('Great fit')

      expect(visible.getByText('Rain Jacket')).toBeInTheDocument()
      expect(visible.getByText('ana@mail.com')).toBeInTheDocument()
      expect(visible.getByText('Keeps the rain out.')).toBeInTheDocument()
      expect(visible.getByText('Visible')).toBeInTheDocument()
      expect((await rowOf('Too tight')).getByText('Hidden')).toBeInTheDocument()
    })

    it('says the reviews could not be loaded', async () => {
      server.use(http.get(apiUrl('/api/admin/reviews'), () => new HttpResponse(null, { status: 500 })))
      renderPage()

      expect(await screen.findByText('Could not load the reviews')).toBeInTheDocument()
    })

    it('says no reviews were found', async () => {
      mockList([])
      renderPage()

      expect(await screen.findByText('No reviews found')).toBeInTheDocument()
    })

    it('asks for the first page without filters by default', async () => {
      mockList()
      renderPage()

      await screen.findByText('Great fit')

      expect(params[0]).toMatchObject({ page: '0' })
      expect(params[0]).not.toHaveProperty('hidden')
    })

    it('asks for the search and the visibility in the address', async () => {
      mockList()
      renderPage('/admin/reviews?q=jacket&hidden=true')

      await screen.findByText('Great fit')

      expect(params[0]).toMatchObject({ q: 'jacket', hidden: 'true' })
    })

    it('asks for the next page', async () => {
      mockList(reviews, 2)
      renderPage()

      await userEvent.click(await screen.findByRole('button', { name: 'Next page' }))

      await waitFor(() => expect(params.at(-1)).toMatchObject({ page: '1' }))
    })
  })

  describe('product link', () => {
    it('links to the product when the user can see products', async () => {
      signIn(['PRODUCTS_READ'])
      mockList()
      renderPage()

      expect(await screen.findByRole('link', { name: 'Rain Jacket' })).toHaveAttribute('href', '/admin/products/9')
    })

    it('shows only the name when the user cannot see products', async () => {
      signIn([])
      mockList()
      renderPage()

      await screen.findByText('Rain Jacket')

      expect(screen.queryByRole('link', { name: 'Rain Jacket' })).not.toBeInTheDocument()
    })
  })

  describe('hiding and showing', () => {
    it('offers no action without permission to edit', async () => {
      signIn([])
      mockList()
      renderPage()

      await screen.findByText('Great fit')

      expect(screen.queryByRole('button', { name: 'Hide' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Show' })).not.toBeInTheDocument()
    })

    it('hides a visible review and tells the user', async () => {
      signIn()
      mockList()
      mockPost('/api/admin/reviews/5/hide')
      renderPage()

      await userEvent.click((await rowOf('Great fit')).getByRole('button', { name: 'Hide' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Review hidden'))
      expect(posts).toContain('/api/admin/reviews/5/hide')
    })

    it('shows a hidden review again and tells the user', async () => {
      signIn()
      mockList()
      mockPost('/api/admin/reviews/6/show')
      renderPage()

      await userEvent.click((await rowOf('Too tight')).getByRole('button', { name: 'Show' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Review is visible again'))
      expect(posts).toContain('/api/admin/reviews/6/show')
    })

    it('shows the message the server sends when it refuses', async () => {
      signIn()
      mockList()
      mockPost('/api/admin/reviews/5/hide', 409, { message: 'Review already hidden' })
      renderPage()

      await userEvent.click((await rowOf('Great fit')).getByRole('button', { name: 'Hide' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Review already hidden')
      expect(toast.success).not.toHaveBeenCalled()
    })

    it('shows a default message when the server sends none', async () => {
      signIn()
      mockList()
      mockPost('/api/admin/reviews/5/hide', 500)
      renderPage()

      await userEvent.click((await rowOf('Great fit')).getByRole('button', { name: 'Hide' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not update the review')
    })
  })
})
