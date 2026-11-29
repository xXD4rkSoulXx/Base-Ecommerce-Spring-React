import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Shop } from '@/pages/Shop'
import { buildProduct } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

type Callback = (entries: Array<{ isIntersecting: boolean }>) => void

let callback: Callback

class FakeIntersectionObserver {
  constructor(cb: Callback) {
    callback = cb
  }

  observe = vi.fn()
  disconnect = vi.fn()
}

const buildPage = (content: object[], page: number, last: boolean) => ({
  content,
  page,
  size: 12,
  totalElements: 3,
  totalPages: 2,
  first: page === 0,
  last
})

const jacket = buildProduct({ id: 1, name: 'Rain Jacket' })
const shoe = buildProduct({ id: 2, name: 'Trail Shoe', category: 'FOOTWEAR' })
const cap = buildProduct({ id: 3, name: 'Old Cap', category: 'ACCESSORIES' })

let params: Record<string, string>[]

const mockProducts = () =>
  server.use(
    http.get(apiUrl('/api/products'), ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams)
      params.push(query)

      return HttpResponse.json(query.page === '1' ? buildPage([cap], 1, true) : buildPage([jacket, shoe], 0, false))
    })
  )

const categoryButton = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })

const renderPage = (entry = '/shop') => renderWithProviders(<Shop />, [entry])

describe('Shop', () => {
  beforeEach(() => {
    params = []
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    localStorage.clear()
    mockProducts()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows a loading message and then the products with their count', async () => {
    renderPage()

    expect(screen.getByText('Loading archive...')).toBeInTheDocument()
    expect(await screen.findByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('Trail Shoe')).toBeInTheDocument()
    expect(screen.getByText('2 items loaded from archive')).toBeInTheDocument()
    expect(screen.queryByText('Loading archive...')).not.toBeInTheDocument()
  })

  it('asks for the first page, the latest products and every category by default', async () => {
    renderPage()

    await screen.findByText('Rain Jacket')

    expect(params).toEqual([{ page: '0', size: '12', sortBy: 'recent' }])
    expect(categoryButton('ALL')).toHaveAttribute('aria-pressed', 'true')
  })

  it('starts with the category and the sort that are in the address', async () => {
    renderPage('/shop?category=FOOTWEAR&sort=top_rated')

    await screen.findByText('Rain Jacket')

    expect(params).toEqual([{ category: 'FOOTWEAR', page: '0', size: '12', sortBy: 'top_rated' }])
    expect(categoryButton('FOOTWEAR')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('combobox')).toHaveValue('top_rated')
  })

  it('filters by the category that is clicked and goes back to all of them', async () => {
    renderPage()
    await screen.findByText('Rain Jacket')

    await userEvent.click(categoryButton('TOPS'))

    await waitFor(() => expect(params.at(-1)).toEqual({ category: 'TOPS', page: '0', size: '12', sortBy: 'recent' }))
    expect(categoryButton('TOPS')).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(categoryButton('ALL'))

    await waitFor(() => expect(params.at(-1)).toEqual({ page: '0', size: '12', sortBy: 'recent' }))
    expect(categoryButton('ALL')).toHaveAttribute('aria-pressed', 'true')
  })

  it('sorts by the option that is chosen', async () => {
    renderPage()
    await screen.findByText('Rain Jacket')

    await userEvent.selectOptions(screen.getByRole('combobox'), 'price_asc')

    await waitFor(() => expect(params.at(-1)).toEqual({ page: '0', size: '12', sortBy: 'price_asc' }))
  })

  it('loads the next page when the end of the list comes into view', async () => {
    renderPage()
    await screen.findByText('Rain Jacket')
    expect(screen.queryByText('END OF ARCHIVE')).not.toBeInTheDocument()

    act(() => callback([{ isIntersecting: true }]))

    expect(await screen.findByText('Old Cap')).toBeInTheDocument()
    expect(params.map((query) => query.page)).toEqual(['0', '1'])
    expect(screen.getByText('3 items loaded from archive')).toBeInTheDocument()
    expect(await screen.findByText('END OF ARCHIVE')).toBeInTheDocument()
  })

  it('shows an error when the products cannot be loaded', async () => {
    server.use(http.get(apiUrl('/api/products'), () => new HttpResponse(null, { status: 500 })))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the products')
    expect(screen.queryByText('END OF ARCHIVE')).not.toBeInTheDocument()
  })

  it('shows no products and no end marker when the archive is empty', async () => {
    server.use(http.get(apiUrl('/api/products'), () => HttpResponse.json(buildPage([], 0, true))))
    renderPage()

    expect(await screen.findByText('0 items loaded from archive')).toBeInTheDocument()
    expect(screen.queryByText('END OF ARCHIVE')).not.toBeInTheDocument()
  })
})
