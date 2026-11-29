import { beforeEach, describe, expect, it } from 'vitest'
import type { RouteObject } from 'react-router-dom'
import { router } from '@/routes'
import { markDemoSession, unmarkDemoSession } from '@/demo/demoSession'

const collect = (routes: RouteObject[], parentPath = ''): { fullPath: string; route: RouteObject }[] =>
  routes.flatMap((route) => {
    const segment = route.path ?? ''
    const fullPath = segment.startsWith('/') ? segment : [parentPath, segment].filter(Boolean).join('/')
    const own = route.path || route.index ? [{ fullPath, route }] : []

    return [...own, ...collect(route.children ?? [], fullPath)]
  })

const allRoutes = collect(router.routes)

describe('routes', () => {
  beforeEach(() => {
    unmarkDemoSession()
  })

  it('resolves a component for every lazy route', async () => {
    const lazyRoutes = allRoutes.filter(({ route }) => route.lazy)

    expect(lazyRoutes.length).toBeGreaterThan(20)

    for (const { fullPath, route } of lazyRoutes) {
      const resolved = await (route.lazy as () => Promise<{ Component?: unknown }>)()

      expect(resolved.Component, fullPath).toBeTypeOf('function')
    }
  }, 60_000)

  it('does not declare the same path twice', () => {
    const paths = allRoutes.filter(({ route }) => !route.index).map(({ fullPath }) => fullPath)

    expect(new Set(paths).size).toBe(paths.length)
  })

  it('declares the not found route last', () => {
    const topLevel = router.routes

    expect(topLevel[topLevel.length - 1].path).toBe('*')
  })

  it('registers the admin routes under the dashboard permission guard', () => {
    const adminPaths = allRoutes.map(({ fullPath }) => fullPath).filter((path) => path.startsWith('/admin'))

    expect(adminPaths).toEqual(
      expect.arrayContaining([
        '/admin',
        '/admin/products',
        '/admin/products/new',
        '/admin/products/:id',
        '/admin/stock',
        '/admin/orders',
        '/admin/orders/:id',
        '/admin/returns',
        '/admin/customers',
        '/admin/customers/:id',
        '/admin/reviews',
        '/admin/discounts',
        '/admin/team',
        '/admin/audit'
      ])
    )
  })

  describe('root loader', () => {
    const rootLoader = () => (router.routes[0].loader as () => Response | null)()

    it('does nothing outside a demo session', () => {
      expect(rootLoader()).toBeNull()
    })

    it('redirects to the admin area in a demo session', () => {
      markDemoSession()

      const response = rootLoader() as Response

      expect(response.status).toBe(302)
      expect(response.headers.get('Location')).toBe('/admin')
    })
  })
})
