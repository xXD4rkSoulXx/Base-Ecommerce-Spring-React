import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SelectField } from '@/components/ui/SelectField'

const renderSelect = (props: Partial<React.ComponentProps<typeof SelectField>> = {}) =>
  render(
    <SelectField label="Category" {...props}>
      <option value="">Select a category</option>
      <option value="TOPS">Tops</option>
    </SelectField>
  )

describe('SelectField', () => {
  it('links the label to the select and shows the options', () => {
    renderSelect()

    expect(screen.getByLabelText('Category')).toBeInTheDocument()
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Select a category', 'Tops'])
  })

  it('passes the select props through', async () => {
    const onChange = vi.fn()
    renderSelect({ onChange })

    await userEvent.selectOptions(screen.getByLabelText('Category'), 'TOPS')

    expect(onChange).toHaveBeenCalledOnce()
    expect(screen.getByLabelText('Category')).toHaveValue('TOPS')
  })

  it('shows no error by default', () => {
    renderSelect()

    expect(screen.getByLabelText('Category')).toHaveAttribute('aria-invalid', 'false')
  })

  it('shows the error, marks the select invalid and links them', () => {
    renderSelect({ error: 'Select a category now' })

    const select = screen.getByLabelText('Category')

    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAttribute('aria-describedby', screen.getByText('Select a category now').id)
  })

  it('can be disabled', () => {
    renderSelect({ disabled: true })

    expect(screen.getByLabelText('Category')).toBeDisabled()
  })
})
