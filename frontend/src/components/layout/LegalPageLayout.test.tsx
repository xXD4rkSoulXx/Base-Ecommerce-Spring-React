import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LegalPageLayout } from '@/components/layout/LegalPageLayout'
import { APP_NAME } from '@/constants'

describe('LegalPageLayout', () => {
  it('shows the title as the main heading', () => {
    render(
      <LegalPageLayout title="Terms" updated="November 28, 2026">
        <p>Body</p>
      </LegalPageLayout>
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Terms' })).toBeInTheDocument()
  })

  it('shows when the page was last updated', () => {
    render(
      <LegalPageLayout title="Terms" updated="November 28, 2026">
        <p>Body</p>
      </LegalPageLayout>
    )

    expect(screen.getByText('Last updated November 28, 2026')).toBeInTheDocument()
  })

  it('warns that the store is a demo', () => {
    render(
      <LegalPageLayout title="Terms" updated="November 28, 2026">
        <p>Body</p>
      </LegalPageLayout>
    )

    expect(screen.getByText(new RegExp(`${APP_NAME} is a portfolio project, not a real store`))).toBeInTheDocument()
  })

  it('renders its content', () => {
    render(
      <LegalPageLayout title="Terms" updated="November 28, 2026">
        <p>Body</p>
      </LegalPageLayout>
    )

    expect(screen.getByText('Body')).toBeInTheDocument()
  })
})
