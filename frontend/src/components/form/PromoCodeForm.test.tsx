import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PromoCodeForm } from '@/components/form/PromoCodeForm'

const renderForm = (error: string | null = null) => {
  const onApply = vi.fn()

  render(<PromoCodeForm onApply={onApply} error={error} />)

  return onApply
}

const input = () => screen.getByLabelText('Promo code')
const apply = () => userEvent.click(screen.getByRole('button', { name: 'Apply' }))

describe('PromoCodeForm', () => {
  it('starts with an empty field and no error', () => {
    renderForm()

    expect(input()).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sends the code and clears the field', async () => {
    const onApply = renderForm()
    await userEvent.type(input(), 'SAVE10')

    await apply()

    expect(onApply).toHaveBeenCalledWith('SAVE10')
    expect(input()).toHaveValue('')
  })

  it('sends the code without the surrounding spaces', async () => {
    const onApply = renderForm()
    await userEvent.type(input(), '  SAVE10  ')

    await apply()

    expect(onApply).toHaveBeenCalledWith('SAVE10')
  })

  it('applies the code with the Enter key', async () => {
    const onApply = renderForm()

    await userEvent.type(input(), 'SAVE10{Enter}')

    expect(onApply).toHaveBeenCalledWith('SAVE10')
  })

  it('asks for a code and sends nothing when the field is empty', async () => {
    const onApply = renderForm()

    await apply()

    expect(await screen.findByText('Enter a promo code')).toBeInTheDocument()
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(onApply).not.toHaveBeenCalled()
  })

  it('asks for a code when there are only spaces', async () => {
    const onApply = renderForm()
    await userEvent.type(input(), '   ')

    await apply()

    expect(await screen.findByText('Enter a promo code')).toBeInTheDocument()
    expect(onApply).not.toHaveBeenCalled()
  })

  it('rejects a code longer than 20 characters', async () => {
    const onApply = renderForm()
    await userEvent.click(input())
    await userEvent.paste('A'.repeat(21))

    await apply()

    expect(await screen.findByText('Invalid discount code')).toBeInTheDocument()
    expect(onApply).not.toHaveBeenCalled()
  })

  it('shows the error that comes from the server', () => {
    renderForm('This code has expired')

    expect(screen.getByRole('alert')).toHaveTextContent('This code has expired')
  })

  it('shows its own validation message before the one from the server', async () => {
    renderForm('This code has expired')

    await apply()

    expect(await screen.findByText('Enter a promo code')).toBeInTheDocument()
    expect(screen.queryByText('This code has expired')).not.toBeInTheDocument()
  })
})
