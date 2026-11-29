import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Search } from '@/pages/Search'
import { buildProduct } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const jacket = buildProduct({ id: 1, name: 'Rain Jacket' })
const parka = buildProduct({ id: 2, name: 'Rain Parka' })

const buildPage = (content: object[], overrides: object = {}) => ({
  content,
  page: 0,
  size: 12,
  totalElements: content.length,
  totalPages: 1,
  first: true,
  last: true,
  ...overrides
})

let params: Record<string, string>[]

const mockSearch = (page: object = buildPage([jacket, parka])) =>
  server.use(
    http.get(apiUrl('/api/products/search'), ({ request }) => {
      params.push(Object.fromEntries(new URL(request.url).searchParams))

      return HttpResponse.json(page)
    })
  )

const renderPage = (entry = '/search') => renderWithProviders(<Search />, [entry])

describe('Search', () => {
  beforeEach(() => {
    params = []
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    localStorage.clear()
    mockSearch()
  })

  it('shows only the search box when there is nothing to search', async () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: 'Locate' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Search products' })).toHaveValue('')
    expect(screen.queryByText(/result/)).not.toBeInTheDocument()

    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(params).toEqual([])
  })

  it('starts with the search text that is in the address and shows the results', async () => {
    renderPage('/search?q=rain')

    expect(screen.getByRole('textbox', { name: 'Search products' })).toHaveValue('rain')
    expect(screen.getByText('Searching...')).toBeInTheDocument()
    expect(await screen.findByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('Rain Parka')).toBeInTheDocument()
    expect(screen.getByText('2 results for "rain"')).toBeInTheDocument()
    expect(params).toEqual([{ q: 'rain', page: '0', size: '12' }])
  })

  it('searches when the customer submits the text', async () => {
    renderPage()

    await userEvent.type(screen.getByRole('textbox', { name: 'Search products' }), 'rain{Enter}')

    expect(await screen.findByText('Rain Jacket')).toBeInTheDocument()
    expect(params).toEqual([{ q: 'rain', page: '0', size: '12' }])
  })

  it('says there are no results when nothing matches', async () => {
    mockSearch(buildPage([], { totalElements: 0, totalPages: 0 }))
    renderPage('/search?q=zzz')

    expect(await screen.findByText('0 results for "zzz"')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Rain/ })).not.toBeInTheDocument()
  })

  it('uses the singular for one result', async () => {
    mockSearch(buildPage([jacket]))
    renderPage('/search?q=rain')

    expect(await screen.findByText('1 result for "rain"')).toBeInTheDocument()
  })

  it('shows an error when the search fails', async () => {
    server.use(http.get(apiUrl('/api/products/search'), () => new HttpResponse(null, { status: 500 })))
    renderPage('/search?q=rain')

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the results')
  })

  it('clears the text and the results', async () => {
    renderPage('/search?q=rain')
    await screen.findByText('Rain Jacket')

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(screen.getByRole('textbox', { name: 'Search products' })).toHaveValue('')
    expect(screen.queryByText('Rain Jacket')).not.toBeInTheDocument()
    expect(screen.queryByText(/results? for/)).not.toBeInTheDocument()
  })

  it('does not offer to clear an empty search box', () => {
    renderPage()

    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  describe('pagination', () => {
    beforeEach(() => {
      mockSearch(buildPage([jacket, parka], { totalElements: 30, totalPages: 3 }))
    })

    it('shows the pages and asks for the next one', async () => {
      renderPage('/search?q=rain')
      await screen.findByText('Rain Jacket')

      expect(screen.getByText('Page', { exact: false })).toHaveTextContent('Page 1 of 3')

      await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

      await waitFor(() => expect(params.at(-1)).toEqual({ q: 'rain', page: '1', size: '12' }))
    })

    it('starts on the page that is in the address', async () => {
      renderPage('/search?q=rain&page=3')

      await screen.findByText('Rain Jacket')

      expect(params).toEqual([{ q: 'rain', page: '2', size: '12' }])
      expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    })

    it('scrolls to the top when the page changes', async () => {
      renderPage('/search?q=rain')
      await screen.findByText('Rain Jacket')

      await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

      await waitFor(() => expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' }))
    })
  })
})
