import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCreateCheckoutSession } from '@/hooks/useCreateCheckoutSession'
import { createWrapper } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const request = {
  address: {
    recipientName: 'Ana Costa',
    addressLine1: 'Rua A 1',
    city: 'Lisboa',
    postalCode: '1000-001',
    country: 'PT',
    phone: '+351912345678'
  },
  rateId: 'rate-1'
}

describe('useCreateCheckoutSession', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends the browser to the payment page returned by the server', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })
    server.use(
      http.post(apiUrl('/api/checkout/session'), () => HttpResponse.json({ url: 'https://stripe.test/pay/1' }))
    )
    const { result } = renderHook(() => useCreateCheckoutSession(), { wrapper: createWrapper() })

    await result.current.mutateAsync(request)

    expect(assign).toHaveBeenCalledExactlyOnceWith('https://stripe.test/pay/1')
  })

  it('does not redirect when the server refuses', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })
    server.use(http.post(apiUrl('/api/checkout/session'), () => HttpResponse.json({}, { status: 400 })))
    const { result } = renderHook(() => useCreateCheckoutSession(), { wrapper: createWrapper() })

    await expect(result.current.mutateAsync(request)).rejects.toThrow()

    expect(assign).not.toHaveBeenCalled()
  })
})
