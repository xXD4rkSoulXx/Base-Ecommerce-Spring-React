import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Field } from '@/components/ui/Field'

describe('Field', () => {
  it('links the label to the input', () => {
    render(<Field label="City" />)

    expect(screen.getByLabelText('City')).toBeInTheDocument()
  })

  it('passes the input props through', async () => {
    const onChange = vi.fn()
    render(<Field label="City" placeholder="Lisboa" type="tel" maxLength={5} onChange={onChange} />)

    const input = screen.getByLabelText('City')
    await userEvent.type(input, '12')

    expect(input).toHaveAttribute('placeholder', 'Lisboa')
    expect(input).toHaveAttribute('type', 'tel')
    expect(input).toHaveAttribute('maxlength', '5')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('shows no error by default', () => {
    render(<Field label="City" />)

    expect(screen.getByLabelText('City')).toHaveAttribute('aria-invalid', 'false')
    expect(screen.getByLabelText('City')).not.toHaveAttribute('aria-describedby')
  })

  it('shows the error, marks the input invalid and links them', () => {
    render(<Field label="City" error="City is required" />)

    const input = screen.getByLabelText('City')
    const message = screen.getByText('City is required')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', message.id)
  })

  it('shows the icon when there is one', () => {
    render(<Field label="City" icon={<span>pin</span>} />)

    expect(screen.getByText('pin')).toBeInTheDocument()
  })

  it('can be disabled', () => {
    render(<Field label="City" disabled />)

    expect(screen.getByLabelText('City')).toBeDisabled()
  })
})
