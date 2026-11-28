import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { useLogout } from '@/hooks/useLogout'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { createRouterWrapper } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const initialState = useAuthStore.getInitialState()

describe('useLogout', () => {
  beforeEach(() => {
    useAuthStore.setState(initialState, true)
    localStorage.clear()
    useAuthStore.getState().setAuth(buildUser(), 'token')
  })

  it('ends the session after the server logs the user out', async () => {
    let called = false
    server.use(
      http.delete(apiUrl('/api/auth/logout'), () => {
        called = true

        return new HttpResponse(null, { status: 204 })
      })
    )
    const { result } = renderHook(() => useLogout(), { wrapper: createRouterWrapper() })

    await result.current.mutateAsync()

    expect(called).toBe(true)
    await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
  })

  it('ends the session even when the server fails', async () => {
    server.use(http.delete(apiUrl('/api/auth/logout'), () => HttpResponse.json({}, { status: 500 })))
    const { result } = renderHook(() => useLogout(), { wrapper: createRouterWrapper() })

    await expect(result.current.mutateAsync()).rejects.toThrow()

    await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
  })
})
