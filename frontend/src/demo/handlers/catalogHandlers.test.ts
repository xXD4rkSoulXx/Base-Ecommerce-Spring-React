import { beforeEach, describe, expect, it } from 'vitest'
import { getFixtures } from '@/demo/data/fixtures'
import { catalogHandlers, LOW_STOCK_THRESHOLD } from '@/demo/handlers/catalogHandlers'
import type { AdminProductSummaryResponse } from '@/types/admin/adminProduct'
import type { AdminStockItemResponse } from '@/types/admin/adminStock'
import type { PageResponse } from '@/types/page'
import { apiUrl, server } from '@/test/server'

const fixtures = getFixtures()

const getPage = async <T>(path: string) => (await (await fetch(apiUrl(path))).json()) as PageResponse<T>

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

describe('catalogHandlers', () => {
  beforeEach(() => {
    server.use(...catalogHandlers)
  })

  describe('products', () => {
    it('lists every product, newest first, with the stock figures worked out from the active variants', async () => {
      const page = await getPage<AdminProductSummaryResponse>('/api/admin/products?size=100')

      expect(page.totalElements).toBe(fixtures.products.length)

      const ids = page.content.map((product) => product.id)

      expect(ids).toEqual([...ids].sort((a, b) => b - a))

      page.content.forEach((summary) => {
        const active = fixtures.products.find((product) => product.id === summary.id)!.skus.filter((sku) => sku.active)

        expect(summary.totalStock).toBe(sum(active.map((sku) => sku.stock)))
        expect(summary.skuCount).toBe(active.length)
        expect(summary.lowStockSkus).toBe(active.filter((sku) => sku.stock <= LOW_STOCK_THRESHOLD).length)
      })
    })

    it('searches by name or reference, ignoring case', async () => {
      const target = fixtures.products[0]

      const byName = await getPage<AdminProductSummaryResponse>(
        `/api/admin/products?size=100&q=${encodeURIComponent(target.name.toUpperCase())}`
      )
      const byRef = await getPage<AdminProductSummaryResponse>(
        `/api/admin/products?size=100&q=${encodeURIComponent(target.ref.toLowerCase())}`
      )

      expect(byName.content.map((product) => product.id)).toContain(target.id)
      expect(byRef.content.map((product) => product.id)).toContain(target.id)
    })

    it('filters by category', async () => {
      const category = fixtures.products[0].category
      const expected = fixtures.products.filter((product) => product.category === category).length

      const page = await getPage<AdminProductSummaryResponse>(`/api/admin/products?size=100&category=${category}`)

      expect(page.totalElements).toBe(expected)
      page.content.forEach((product) => expect(product.category).toBe(category))
    })

    it('filters the products with low stock', async () => {
      const page = await getPage<AdminProductSummaryResponse>('/api/admin/products?size=100&lowStock=true')

      page.content.forEach((product) => expect(product.lowStockSkus).toBeGreaterThan(0))
    })

    it('does not filter by low stock when it is false', async () => {
      const page = await getPage<AdminProductSummaryResponse>('/api/admin/products?size=100&lowStock=false')

      expect(page.totalElements).toBe(fixtures.products.length)
    })

    it('gives a product by id and answers 404 for one that does not exist', async () => {
      const product = fixtures.products[0]

      const found = await fetch(apiUrl(`/api/admin/products/${product.id}`))
      const missing = await fetch(apiUrl('/api/admin/products/999999'))
      const invalid = await fetch(apiUrl('/api/admin/products/abc'))

      expect(found.status).toBe(200)
      await expect(found.json()).resolves.toMatchObject({ id: product.id, ref: product.ref, name: product.name })
      expect(missing.status).toBe(404)
      expect(invalid.status).toBe(404)
    })
  })

  describe('variants', () => {
    it('lists the variants of a product and answers 404 for an unknown product', async () => {
      const product = fixtures.products[0]

      const found = await fetch(apiUrl(`/api/admin/products/${product.id}/skus`))
      const missing = await fetch(apiUrl('/api/admin/products/999999/skus'))

      expect(((await found.json()) as unknown[]).length).toBe(product.skus.length)
      expect(missing.status).toBe(404)
    })

    it('lists the images of a variant and answers 404 for an unknown one', async () => {
      const product = fixtures.products[0]
      const sku = product.skus[0]

      const found = await fetch(apiUrl(`/api/admin/products/${product.id}/skus/${sku.id}/images`))
      const missing = await fetch(apiUrl(`/api/admin/products/${product.id}/skus/999999/images`))

      expect(((await found.json()) as unknown[]).length).toBe(sku.images.length)
      expect(missing.status).toBe(404)
    })
  })

  describe('stock', () => {
    it('lists only the active variants of active products, lowest stock first', async () => {
      const expected = fixtures.products
        .filter((product) => product.active)
        .flatMap((product) => product.skus.filter((sku) => sku.active)).length

      const page = await getPage<AdminStockItemResponse>('/api/admin/stock?size=100')

      expect(page.totalElements).toBe(expected)

      const levels = page.content.map((item) => item.stock)

      expect(levels).toEqual([...levels].sort((a, b) => a - b))
    })

    it('flags the low stock with the threshold', async () => {
      const page = await getPage<AdminStockItemResponse>('/api/admin/stock?size=100')

      page.content.forEach((item) => expect(item.lowStock).toBe(item.stock <= LOW_STOCK_THRESHOLD))
    })

    it('filters the variants with low stock', async () => {
      const page = await getPage<AdminStockItemResponse>('/api/admin/stock?size=100&lowStock=true')

      page.content.forEach((item) => expect(item.lowStock).toBe(true))
    })

    it('searches by product, reference, colour or size', async () => {
      const item = (await getPage<AdminStockItemResponse>('/api/admin/stock?size=100')).content[0]

      const byName = await getPage<AdminStockItemResponse>(
        `/api/admin/stock?size=100&q=${encodeURIComponent(item.productName)}`
      )
      const byColor = await getPage<AdminStockItemResponse>(`/api/admin/stock?size=100&q=${item.color}`)

      expect(byName.content.map((candidate) => candidate.skuId)).toContain(item.skuId)
      expect(byColor.content.map((candidate) => candidate.skuId)).toContain(item.skuId)
    })
  })
})
