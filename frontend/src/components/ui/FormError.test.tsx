import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormError } from '@/components/ui/FormError'

describe('FormError', () => {
  it('shows the message as an alert, so assistive technology announces it', () => {
    render(<FormError message="Could not save" />)

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save')
  })
})
