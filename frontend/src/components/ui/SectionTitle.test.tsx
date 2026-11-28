import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SectionTitle } from '@/components/ui/SectionTitle'

describe('SectionTitle', () => {
  it('shows the text and the icon', () => {
    render(<SectionTitle icon={<span>icon</span>}>Items</SectionTitle>)

    expect(screen.getByRole('heading', { name: 'Items' })).toBeInTheDocument()
    expect(screen.getByText('icon')).toBeInTheDocument()
  })

  it('is a second level heading by default', () => {
    render(<SectionTitle icon={null}>Items</SectionTitle>)

    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
  })

  it('can be a third level heading', () => {
    render(
      <SectionTitle icon={null} as="h3">
        Items
      </SectionTitle>
    )

    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument()
  })

  it('shows the action when there is one', () => {
    render(
      <SectionTitle icon={null} action={<button type="button">Return items</button>}>
        Items
      </SectionTitle>
    )

    expect(screen.getByRole('button', { name: 'Return items' })).toBeInTheDocument()
  })

  it('shows no action when there is none', () => {
    render(<SectionTitle icon={null}>Items</SectionTitle>)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
