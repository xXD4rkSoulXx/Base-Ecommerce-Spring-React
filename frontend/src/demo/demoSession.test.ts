import { beforeEach, describe, expect, it } from 'vitest'
import { isDemoSession, markDemoSession, unmarkDemoSession } from '@/demo/demoSession'

describe('demoSession', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('isDemoSession: is false when nothing was marked', () => {
    expect(isDemoSession()).toBe(false)
  })

  it('markDemoSession: makes it a demo session', () => {
    markDemoSession()

    expect(isDemoSession()).toBe(true)
  })

  it('unmarkDemoSession: ends the demo session', () => {
    markDemoSession()

    unmarkDemoSession()

    expect(isDemoSession()).toBe(false)
  })

  it('isDemoSession: ignores any value other than true', () => {
    sessionStorage.setItem('velociti-demo-session', 'false')

    expect(isDemoSession()).toBe(false)
  })
})
