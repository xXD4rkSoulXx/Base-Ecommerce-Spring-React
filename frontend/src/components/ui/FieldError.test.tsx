import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FieldError } from '@/components/ui/FieldError'

describe('FieldError', () => {
  it('renders nothing without a message', () => {
    const { container } = render(<FieldError />)

    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing for an empty message', () => {
    const { container } = render(<FieldError message="" />)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows the message with the given id', () => {
    render(<FieldError message="City is required" id="city-error" />)

    expect(screen.getByText('City is required')).toHaveAttribute('id', 'city-error')
  })
})
