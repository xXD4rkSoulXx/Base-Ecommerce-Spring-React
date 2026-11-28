import { beforeEach, describe, expect, it } from 'vitest'
import { getFixtures } from '@/demo/data/fixtures'
import { handlers } from '@/demo/handlers'
import { apiUrl, server } from '@/test/server'

describe('handlers', () => {
  beforeEach(() => {
    server.use(...handlers)
  })

  it('answers the reads of the admin area with data', async () => {
    const response = await fetch(apiUrl('/api/admin/products?size=1'))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({ totalElements: getFixtures().products.length })
  })

  it('answers the dashboard with data', async () => {
    const response = await fetch(apiUrl('/api/admin/dashboard/pending-orders'))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toHaveProperty('count')
  })

  it('answers any change saying the demo is read-only', async () => {
    const response = await fetch(apiUrl('/api/admin/products/1'), { method: 'PUT' })

    expect(response.status).toBe(403)
  })

  it('answers a read that no handler knows about saying the demo is read-only', async () => {
    const response = await fetch(apiUrl('/api/something-else'))

    expect(response.status).toBe(403)
  })
})
