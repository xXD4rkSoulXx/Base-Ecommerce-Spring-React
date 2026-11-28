import { beforeEach, describe, expect, it } from 'vitest'
import { fallbackHandlers } from '@/demo/handlers/fallbackHandlers'
import { apiUrl, server } from '@/test/server'

describe('fallbackHandlers', () => {
  beforeEach(() => {
    server.use(...fallbackHandlers)
  })

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('answers a %s request saying the demo is read-only', async (method) => {
    const response = await fetch(apiUrl('/api/admin/products/1'), { method })

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ message: 'This is a read-only demo. Changes are disabled.' })
  })

  it('answers a read that no other handler knows about in the same way', async () => {
    const response = await fetch(apiUrl('/api/something-else'))

    expect(response.status).toBe(403)
  })
})
