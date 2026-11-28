import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UtcClock } from '@/components/ui/UtcClock'

describe('UtcClock', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-05T10:30:15Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the current time in UTC', () => {
    render(<UtcClock />)

    expect(screen.getByText('UTC 10:30:15')).toBeInTheDocument()
  })

  it('ticks every second', () => {
    render(<UtcClock />)

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByText('UTC 10:30:16')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByText('UTC 10:30:19')).toBeInTheDocument()
  })

  it('keeps showing UTC when the local zone is different', () => {
    vi.setSystemTime(new Date('2026-07-01T23:59:59Z'))
    render(<UtcClock />)

    expect(screen.getByText('UTC 23:59:59')).toBeInTheDocument()
  })

  it('accepts an extra class name', () => {
    render(<UtcClock className="custom" />)

    expect(screen.getByText(/^UTC/)).toHaveClass('custom')
  })

  it('stops the timer when it is removed', () => {
    const { unmount } = render(<UtcClock />)

    unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})
