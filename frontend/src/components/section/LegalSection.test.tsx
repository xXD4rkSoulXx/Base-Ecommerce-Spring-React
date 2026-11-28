import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LegalSection } from '@/components/section/LegalSection'

describe('LegalSection', () => {
  it('shows the title', () => {
    render(<LegalSection title="Returns" />)

    expect(screen.getByRole('heading', { level: 2, name: 'Returns' })).toBeInTheDocument()
  })

  it('shows each paragraph', () => {
    render(<LegalSection title="Returns" paragraphs={['First paragraph', 'Second paragraph']} />)

    expect(screen.getByText('First paragraph')).toBeInTheDocument()
    expect(screen.getByText('Second paragraph')).toBeInTheDocument()
  })

  it('shows the items as a list', () => {
    render(<LegalSection title="Returns" items={['Keep the tags', 'Use the original box']} />)

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Keep the tags',
      'Use the original box'
    ])
  })

  it('shows no list when there are no items', () => {
    render(<LegalSection title="Returns" paragraphs={['Only text']} />)

    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
