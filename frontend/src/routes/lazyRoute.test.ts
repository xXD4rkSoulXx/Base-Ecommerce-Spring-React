import type { ComponentType } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { lazyRoute } from '@/routes/lazyRoute'

const Shop: ComponentType = () => null
const Cart: ComponentType = () => null

describe('lazyRoute', () => {
  it('lazyRoute: resolves the component with the given name', async () => {
    const load = vi.fn().mockResolvedValue({ Shop, Cart })

    await expect(lazyRoute(load, 'Cart')()).resolves.toEqual({ Component: Cart })
  })

  it('lazyRoute: does not load the module until the route is needed', () => {
    const load = vi.fn().mockResolvedValue({ Shop })

    lazyRoute(load, 'Shop')

    expect(load).not.toHaveBeenCalled()
  })

  it('lazyRoute: loads the module when the route is needed', async () => {
    const load = vi.fn().mockResolvedValue({ Shop })

    await lazyRoute(load, 'Shop')()

    expect(load).toHaveBeenCalledOnce()
  })

  it('lazyRoute: fails when the module cannot be loaded', async () => {
    const load = vi.fn().mockRejectedValue(new Error('chunk failed'))

    await expect(lazyRoute(load, 'Shop')()).rejects.toThrow('chunk failed')
  })
})
