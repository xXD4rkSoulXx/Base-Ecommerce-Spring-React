import axios from 'axios'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetServerStatus, trackServerStatus } from '@/lib/serverStatus'
import { useServerStatusStore } from '@/store/useServerStatusStore'
import { apiUrl, server } from '@/test/server'

vi.mock('@/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/constants')>()),
  SERVER_SLOW_AFTER_MS: 30,
  SERVER_RETRY_DELAY_MS: 1
}))

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL })

trackServerStatus(client)

const isWaking = () => useServerStatusStore.getState().isWaking

describe('trackServerStatus', () => {
  beforeEach(() => {
    resetServerStatus()
  })

  it('retries a GET that got a 502 and returns the later response', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/api/products'), () => {
        calls += 1

        return calls === 1 ? new HttpResponse(null, { status: 502 }) : HttpResponse.json({ ok: true })
      })
    )

    const { data } = await client.get('/api/products')

    expect(data).toEqual({ ok: true })
    expect(calls).toBe(2)
  })

  it('gives up after the maximum number of retries', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/api/products'), () => {
        calls += 1

        return new HttpResponse(null, { status: 503 })
      })
    )

    await expect(client.get('/api/products')).rejects.toMatchObject({ response: { status: 503 } })

    expect(calls).toBe(4)
  })

  it('does not retry a request that is not a GET, so nothing is done twice', async () => {
    let calls = 0
    server.use(
      http.post(apiUrl('/api/orders'), () => {
        calls += 1

        return new HttpResponse(null, { status: 502 })
      })
    )

    await expect(client.post('/api/orders', {})).rejects.toMatchObject({ response: { status: 502 } })

    expect(calls).toBe(1)
  })

  it('retries the refresh request even though it is a POST', async () => {
    let calls = 0
    server.use(
      http.post(apiUrl('/api/auth/refresh'), () => {
        calls += 1

        return calls === 1 ? new HttpResponse(null, { status: 502 }) : HttpResponse.json({ accessToken: 'token' })
      })
    )

    const { data } = await client.post('/api/auth/refresh')

    expect(data).toEqual({ accessToken: 'token' })
    expect(calls).toBe(2)
  })

  it('does not retry a real server error', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/api/products'), () => {
        calls += 1

        return new HttpResponse(null, { status: 500 })
      })
    )

    await expect(client.get('/api/products')).rejects.toMatchObject({ response: { status: 500 } })

    expect(calls).toBe(1)
  })

  it('shows the waking message while a request is slow and hides it when the server answers', async () => {
    server.use(
      http.get(apiUrl('/api/products'), async () => {
        await delay(150)

        return HttpResponse.json({ ok: true })
      })
    )

    const request = client.get('/api/products')

    await vi.waitFor(() => expect(isWaking()).toBe(true))
    await request

    expect(isWaking()).toBe(false)
  })

  it('does not show the message when the server answers quickly', async () => {
    server.use(http.get(apiUrl('/api/products'), () => HttpResponse.json({ ok: true })))

    await client.get('/api/products')
    await delay(60)

    expect(isWaking()).toBe(false)
  })

  it('does not show the message again once the server has answered', async () => {
    server.use(
      http.get(apiUrl('/api/fast'), () => HttpResponse.json({ ok: true })),
      http.get(apiUrl('/api/slow'), async () => {
        await delay(100)

        return HttpResponse.json({ ok: true })
      })
    )

    await client.get('/api/fast')
    await client.get('/api/slow')

    expect(isWaking()).toBe(false)
  })

  it('keeps the message on while a request is being retried', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/api/products'), async () => {
        calls += 1
        await delay(40)

        return calls < 3 ? new HttpResponse(null, { status: 502 }) : HttpResponse.json({ ok: true })
      })
    )

    const request = client.get('/api/products')

    await vi.waitFor(() => expect(isWaking()).toBe(true))
    await delay(60)

    expect(isWaking()).toBe(true)

    await request

    expect(isWaking()).toBe(false)
  })
})
