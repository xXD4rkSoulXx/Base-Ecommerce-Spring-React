import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SkipLink } from '@/components/layout/SkipLink'
import { MAIN_CONTENT_ID } from '@/constants'

describe('SkipLink', () => {
  it('points to the main content', () => {
    render(<SkipLink />)

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', `#${MAIN_CONTENT_ID}`)
  })

  it('moves the focus to the main content when pressed', async () => {
    render(
      <>
        <SkipLink />
        <main id={MAIN_CONTENT_ID} tabIndex={-1}>
          Page
        </main>
      </>
    )

    await userEvent.click(screen.getByRole('link', { name: 'Skip to content' }))

    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('does not fail when the page has no main content', async () => {
    render(<SkipLink />)

    await userEvent.click(screen.getByRole('link', { name: 'Skip to content' }))

    expect(screen.getByRole('link', { name: 'Skip to content' })).toBeInTheDocument()
  })
})
