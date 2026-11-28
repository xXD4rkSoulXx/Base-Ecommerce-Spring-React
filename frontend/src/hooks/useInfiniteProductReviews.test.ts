import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { useInfiniteProductReviews } from '@/hooks/useInfiniteProductReviews'
import { createWrapper } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const buildPage = (page: number, last: boolean) => ({
  content: [],
  page,
  size: 5,
  totalElements: 8,
  totalPages: 2,
  first: page === 0,
  last
})

describe('useInfiniteProductReviews', () => {
  it('asks for 5 reviews per page starting at page 0', async () => {
    const params: Record<string, string>[] = []
    server.use(
      http.get(apiUrl('/api/products/7/reviews'), ({ request }) => {
        params.push(Object.fromEntries(new URL(request.url).searchParams))

        return HttpResponse.json(buildPage(0, true))
      })
    )

    const { result } = renderHook(() => useInfiniteProductReviews('7'), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(params).toEqual([{ page: '0', size: '5' }])
  })

  it('asks for the next page while the last one has more', async () => {
    const pages: string[] = []
    server.use(
      http.get(apiUrl('/api/products/7/reviews'), ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'))
        pages.push(String(page))

        return HttpResponse.json(buildPage(page, page === 1))
      })
    )

    const { result } = renderHook(() => useInfiniteProductReviews('7'), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.hasNextPage).toBe(true))
    await result.current.fetchNextPage()

    await waitFor(() => expect(result.current.hasNextPage).toBe(false))
    expect(pages).toEqual(['0', '1'])
  })

  it('does not fetch without a product id', () => {
    const { result } = renderHook(() => useInfiniteProductReviews(undefined), { wrapper: createWrapper() })

    expect(result.current.fetchStatus).toBe('idle')
  })
})
