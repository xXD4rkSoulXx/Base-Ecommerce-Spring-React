import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from '@/components/badge/StatusBadge'

describe('StatusBadge', () => {
  it('renders its content', () => {
    render(<StatusBadge tone="cyan">Active</StatusBadge>)

    expect(screen.getByText('Active')).toBeInTheDocument()
  })

  it.each([
    ['cyan', 'text-neon-cyan'],
    ['pink', 'text-neon-pink'],
    ['muted', 'text-muted-foreground']
  ] as const)('uses the %s colour for the %s tone', (tone, className) => {
    render(<StatusBadge tone={tone}>Label</StatusBadge>)

    expect(screen.getByText('Label')).toHaveClass(className)
  })
})
