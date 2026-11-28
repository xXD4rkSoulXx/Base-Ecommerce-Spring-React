import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useChangePassword } from '@/hooks/useChangePassword'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { createRouterWrapper } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const initialState = useAuthStore.getInitialState()
const request = { currentPassword: 'old-pass-1', newPassword: 'new-pass-1' }

describe('useChangePassword', () => {
  beforeEach(() => {
    useAuthStore.setState(initialState, true)
    localStorage.clear()
    vi.mocked(toast.success).mockClear()
    useAuthStore.getState().setAuth(buildUser(), 'token')
  })

  it('warns the user and ends the session after the password changes', async () => {
    let body: unknown
    server.use(
      http.put(apiUrl('/api/auth/password'), async ({ request: req }) => {
        body = await req.json()

        return new HttpResponse(null, { status: 204 })
      })
    )
    const { result } = renderHook(() => useChangePassword(), { wrapper: createRouterWrapper() })

    await result.current.mutateAsync(request)

    expect(body).toEqual(request)
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('Password updated. Please sign in again.')
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('keeps the session when the server refuses', async () => {
    server.use(http.put(apiUrl('/api/auth/password'), () => HttpResponse.json({}, { status: 400 })))
    const { result } = renderHook(() => useChangePassword(), { wrapper: createRouterWrapper() })

    await expect(result.current.mutateAsync(request)).rejects.toThrow()

    expect(toast.success).not.toHaveBeenCalled()
    expect(useAuthStore.getState().user).not.toBeNull()
  })
})
