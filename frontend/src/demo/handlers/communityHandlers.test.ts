import { beforeEach, describe, expect, it } from 'vitest'
import { getFixtures } from '@/demo/data/fixtures'
import { communityHandlers } from '@/demo/handlers/communityHandlers'
import type { AdminAuditLogResponse } from '@/types/admin/adminAuditLog'
import type { AdminDiscountCodeResponse } from '@/types/admin/adminDiscountCode'
import type { AdminReviewResponse } from '@/types/admin/adminReview'
import type { AdminTeamMemberResponse } from '@/types/admin/adminTeam'
import type { PageResponse } from '@/types/page'
import { apiUrl, server } from '@/test/server'

const fixtures = getFixtures()

const getPage = async <T>(path: string) => (await (await fetch(apiUrl(path))).json()) as PageResponse<T>

const isNewestFirst = (dates: string[]) => {
  const times = dates.map((date) => Date.parse(date))

  return times.every((time, index) => index === 0 || times[index - 1] >= time)
}

describe('communityHandlers', () => {
  beforeEach(() => {
    server.use(...communityHandlers)
  })

  describe('reviews', () => {
    it('lists the reviews newest first, with the date as text', async () => {
      const page = await getPage<AdminReviewResponse>('/api/admin/reviews?size=100')

      expect(page.totalElements).toBe(fixtures.reviews.length)
      expect(isNewestFirst(page.content.map((review) => review.createdAt))).toBe(true)
      page.content.forEach((review) => expect(typeof review.createdAt).toBe('string'))
    })

    it('filters the hidden and the visible reviews', async () => {
      const hidden = await getPage<AdminReviewResponse>('/api/admin/reviews?size=100&hidden=true')
      const visible = await getPage<AdminReviewResponse>('/api/admin/reviews?size=100&hidden=false')

      expect(hidden.totalElements).toBe(fixtures.reviews.filter((review) => review.hidden).length)
      expect(visible.totalElements).toBe(fixtures.reviews.filter((review) => !review.hidden).length)
      hidden.content.forEach((review) => expect(review.hidden).toBe(true))
      visible.content.forEach((review) => expect(review.hidden).toBe(false))
    })

    it('searches by product, customer or title', async () => {
      const review = fixtures.reviews[0]

      const byTitle = await getPage<AdminReviewResponse>(
        `/api/admin/reviews?size=100&q=${encodeURIComponent(review.title)}`
      )
      const byCustomer = await getPage<AdminReviewResponse>(
        `/api/admin/reviews?size=100&q=${encodeURIComponent(review.customerEmail)}`
      )

      expect(byTitle.content.map((candidate) => candidate.id)).toContain(review.id)
      expect(byCustomer.content.map((candidate) => candidate.id)).toContain(review.id)
    })
  })

  describe('discount codes', () => {
    it('lists the codes newest first, with the number of orders that used each one', async () => {
      const page = await getPage<AdminDiscountCodeResponse>('/api/admin/discount-codes?size=100')

      expect(page.totalElements).toBe(fixtures.discountCodes.length)
      expect(isNewestFirst(page.content.map((code) => code.createdAt))).toBe(true)

      page.content.forEach((code) =>
        expect(code.orders).toBe(fixtures.orders.filter((order) => order.discountCode === code.code).length)
      )
    })

    it('filters the active and the inactive codes', async () => {
      const active = await getPage<AdminDiscountCodeResponse>('/api/admin/discount-codes?size=100&active=true')
      const inactive = await getPage<AdminDiscountCodeResponse>('/api/admin/discount-codes?size=100&active=false')

      expect(active.totalElements).toBe(fixtures.discountCodes.filter((code) => code.active).length)
      expect(inactive.totalElements).toBe(fixtures.discountCodes.filter((code) => !code.active).length)
    })

    it('searches by code, ignoring case', async () => {
      const page = await getPage<AdminDiscountCodeResponse>('/api/admin/discount-codes?size=100&q=welcome')

      expect(page.content.map((code) => code.code)).toEqual(['WELCOME10'])
    })
  })

  describe('team', () => {
    it('lists the whole team', async () => {
      const team = (await (await fetch(apiUrl('/api/admin/team'))).json()) as AdminTeamMemberResponse[]

      expect(team).toHaveLength(fixtures.team.length)
    })
  })

  describe('audit log', () => {
    it('lists the records newest first', async () => {
      const page = await getPage<AdminAuditLogResponse>('/api/admin/audit-logs?size=100')

      expect(page.totalElements).toBe(fixtures.auditLogs.length)
      expect(isNewestFirst(page.content.map((log) => log.createdAt))).toBe(true)
    })

    it('filters by type of item and by action', async () => {
      const { entityType, action } = fixtures.auditLogs[0]

      const byType = await getPage<AdminAuditLogResponse>(`/api/admin/audit-logs?size=100&entityType=${entityType}`)
      const byAction = await getPage<AdminAuditLogResponse>(`/api/admin/audit-logs?size=100&action=${action}`)

      expect(byType.totalElements).toBe(fixtures.auditLogs.filter((log) => log.entityType === entityType).length)
      expect(byAction.totalElements).toBe(fixtures.auditLogs.filter((log) => log.action === action).length)
    })

    it('searches by who did it, by item or by details', async () => {
      const log = fixtures.auditLogs[0]

      const byActor = await getPage<AdminAuditLogResponse>(
        `/api/admin/audit-logs?size=100&q=${encodeURIComponent(log.actorEmail)}`
      )

      expect(byActor.content.map((candidate) => candidate.id)).toContain(log.id)
    })
  })
})
