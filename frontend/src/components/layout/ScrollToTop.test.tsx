import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ScrollToTop } from '@/components/layout/ScrollToTop'
import { renderWithProviders } from '@/test/render'

const renderScrollToTop = () =>
  renderWithProviders(
    <>
      <ScrollToTop />
      <Link to="/other">Other page</Link>
      <Link to="/page?tab=2">Same page, other tab</Link>
    </>,
    ['/page']
  )

describe('ScrollToTop', () => {
  let scrollTo: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    scrollTo.mockRestore()
  })

  it('scrolls to the top when it first renders', () => {
    renderScrollToTop()

    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('scrolls to the top again when the page changes', async () => {
    renderScrollToTop()

    await userEvent.click(screen.getByRole('link', { name: 'Other page' }))

    expect(scrollTo).toHaveBeenCalledTimes(2)
  })

  it('does not scroll when only the query string changes', async () => {
    renderScrollToTop()

    await userEvent.click(screen.getByRole('link', { name: 'Same page, other tab' }))

    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('renders nothing', () => {
    const { container } = renderScrollToTop()

    expect(container.querySelector('div')).toBeNull()
  })
})
