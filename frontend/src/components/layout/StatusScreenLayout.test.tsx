import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { StatusScreenLayout } from '@/components/layout/StatusScreenLayout'
import { APP_NAME } from '@/constants'

describe('StatusScreenLayout', () => {
  beforeEach(() => {
    document.title = 'initial'
  })

  it('renders its content', () => {
    render(<StatusScreenLayout>Not found</StatusScreenLayout>)

    expect(screen.getByText('Not found')).toBeInTheDocument()
  })

  it('sets the page title when it has one', () => {
    render(<StatusScreenLayout title="Not found">Content</StatusScreenLayout>)

    expect(document.title).toBe(`Not found - ${APP_NAME}`)
  })

  it('leaves the page title alone when it has none', () => {
    render(<StatusScreenLayout>Content</StatusScreenLayout>)

    expect(document.title).toBe('initial')
  })

  it('shows the glow only when asked to', () => {
    const { container, rerender } = render(<StatusScreenLayout>Content</StatusScreenLayout>)

    expect(container.querySelector('.blur-3xl')).toBeNull()

    rerender(<StatusScreenLayout glow="top">Content</StatusScreenLayout>)

    expect(container.querySelector('.blur-3xl')).toHaveClass('-top-32')

    rerender(<StatusScreenLayout glow="bottom">Content</StatusScreenLayout>)

    expect(container.querySelector('.blur-3xl')).toHaveClass('-bottom-32')
  })
})
