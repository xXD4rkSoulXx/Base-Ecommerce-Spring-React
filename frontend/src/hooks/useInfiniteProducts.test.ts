import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SORT, PRODUCT_PAGE_SIZE } from '@/constants'
import { useInfiniteProducts } from '@/hooks/useInfiniteProducts'
import { createRouterWrapper } from '@/test/render'
import { apiUrl, server } from '@/test/server'

let params: Record<string, string>[]

const mockProducts = (lastPage = 1) =>
  server.use(
    http.get(apiUrl('/api/products'), ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams)

      params.push(query)

      const page = Number(query.page)

      return HttpResponse.json({
        content: [],
        page,
        size: Number(query.size),
        totalElements: 0,
        totalPages: lastPage + 1,
        first: page === 0,
        last: page === lastPage
      })
    })
  )

const renderProducts = (entry = '/shop') =>
  renderHook(() => useInfiniteProducts(), { wrapper: createRouterWrapper([entry]) })

describe('useInfiniteProducts', () => {
  beforeEach(() => {
    params = []
  })

  it('leaves the category out when there is none in the address', async () => {
    mockProducts()
    renderProducts()

    await waitFor(() => expect(params).toHaveLength(1))

    expect(params[0]).not.toHaveProperty('category')
  })

  it('sends the category in the address', async () => {
    mockProducts()
    renderProducts('/shop?category=OUTERWEAR')

    await waitFor(() => expect(params).toHaveLength(1))

    expect(params[0]).toMatchObject({ category: 'OUTERWEAR' })
  })

  it('asks for the first page with the default size and sorting', async () => {
    mockProducts()
    renderProducts()

    await waitFor(() => expect(params).toHaveLength(1))

    expect(params[0]).toMatchObject({ page: '0', size: String(PRODUCT_PAGE_SIZE), sortBy: DEFAULT_SORT })
  })

  it('sends the sorting in the address', async () => {
    mockProducts()
    renderProducts('/shop?sort=price_asc')

    await waitFor(() => expect(params).toHaveLength(1))

    expect(params[0]).toMatchObject({ sortBy: 'price_asc' })
  })

  it('offers the next page while the last one has not been reached', async () => {
    mockProducts(1)
    const { result } = renderProducts()

    await waitFor(() => expect(result.current.hasNextPage).toBe(true))
  })

  it('asks for the next page and stops after the last one', async () => {
    mockProducts(1)
    const { result } = renderProducts()
    await waitFor(() => expect(result.current.hasNextPage).toBe(true))

    await result.current.fetchNextPage()

    await waitFor(() => expect(result.current.hasNextPage).toBe(false))
    expect(params.map((query) => query.page)).toEqual(['0', '1'])
  })
})
