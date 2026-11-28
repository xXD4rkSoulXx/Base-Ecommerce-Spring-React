import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { useSearchProducts } from '@/hooks/useSearchProducts'
import { createRouterWrapper } from '@/test/render'
import { captureRequestParams } from '@/test/requests'
import { apiUrl, server } from '@/test/server'

const requestFor = (entry: string) => captureRequestParams('/api/products/search', useSearchProducts, entry)

describe('useSearchProducts', () => {
  it('sends the search text with the product page size', async () => {
    expect(await requestFor('/search?q=jacket')).toEqual({ q: 'jacket', page: '0', size: '12' })
  })

  it('turns the page into a zero-based index', async () => {
    expect(await requestFor('/search?q=jacket&page=3')).toEqual({ q: 'jacket', page: '2', size: '12' })
  })

  it('does not search without text', () => {
    let called = false
    server.use(
      http.get(apiUrl('/api/products/search'), () => {
        called = true

        return HttpResponse.json({ content: [] })
      })
    )

    const { result } = renderHook(() => useSearchProducts(), { wrapper: createRouterWrapper(['/search']) })

    expect(result.current.fetchStatus).toBe('idle')
    expect(called).toBe(false)
  })
})
