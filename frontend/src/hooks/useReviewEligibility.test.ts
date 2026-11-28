import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { useReviewEligibility } from '@/hooks/useReviewEligibility'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { createWrapper } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const initialState = useAuthStore.getInitialState()

describe('useReviewEligibility', () => {
  beforeEach(() => {
    useAuthStore.setState(initialState, true)
    localStorage.clear()
  })

  it('fetches the eligibility when signed in', async () => {
    useAuthStore.getState().setAuth(buildUser(), 'token')
    server.use(http.get(apiUrl('/api/products/7/review/eligibility'), () => HttpResponse.json({ status: 'ELIGIBLE' })))

    const { result } = renderHook(() => useReviewEligibility('7'), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.data).toEqual({ status: 'ELIGIBLE' }))
  })

  it('does not fetch for a guest', () => {
    const { result } = renderHook(() => useReviewEligibility('7'), { wrapper: createWrapper() })

    expect(result.current.fetchStatus).toBe('idle')
  })

  it('does not fetch without a product id', () => {
    useAuthStore.getState().setAuth(buildUser(), 'token')

    const { result } = renderHook(() => useReviewEligibility(undefined), { wrapper: createWrapper() })

    expect(result.current.fetchStatus).toBe('idle')
  })
})
