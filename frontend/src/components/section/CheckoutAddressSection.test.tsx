import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm, type FieldErrors } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { CheckoutAddressSection } from '@/components/section/CheckoutAddressSection'
import type { CheckoutAddressForm } from '@/schemas/checkout'

interface HostProps {
  errors?: FieldErrors<CheckoutAddressForm>
  error?: string | null
  onCountryChange: (country: string) => void
}

const Host = ({ errors = {}, error = null, onCountryChange }: HostProps) => {
  const { register } = useForm<CheckoutAddressForm>({
    defaultValues: {
      recipientName: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'PT',
      phoneCountry: 'PT',
      phone: ''
    }
  })

  return <CheckoutAddressSection register={register} errors={errors} error={error} onCountryChange={onCountryChange} />
}

const renderSection = (props: Partial<HostProps> = {}) => {
  const onCountryChange = vi.fn()

  render(<Host onCountryChange={onCountryChange} {...props} />)

  return onCountryChange
}

describe('CheckoutAddressSection', () => {
  it('shows every address field', () => {
    renderSection()

    expect(screen.getByLabelText('Full Name')).toBeInTheDocument()
    expect(screen.getByLabelText('Dial Code')).toBeInTheDocument()
    expect(screen.getByLabelText('Phone')).toBeInTheDocument()
    expect(screen.getByLabelText('Address Line 1')).toBeInTheDocument()
    expect(screen.getByLabelText('Address Line 2 (optional)')).toBeInTheDocument()
    expect(screen.getByLabelText('City')).toBeInTheDocument()
    expect(screen.getByLabelText('Postal Code')).toBeInTheDocument()
    expect(screen.getByLabelText('State / Region (optional)')).toBeInTheDocument()
    expect(screen.getByLabelText('Country')).toBeInTheDocument()
  })

  it('starts with Portugal as the country and the dial code', () => {
    renderSection()

    expect(screen.getByLabelText('Country')).toHaveValue('PT')
    expect(screen.getByLabelText('Dial Code')).toHaveValue('PT')
  })

  it('lists the countries by name in alphabetical order', () => {
    renderSection()

    const names = within(screen.getByLabelText('Country'))
      .getAllByRole('option')
      .map((option) => option.textContent ?? '')

    expect(names).toContain('Portugal')
    expect(names).toContain('Spain')
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('shows the dial code next to each country in the dial code list', () => {
    renderSection()

    expect(screen.getByRole('option', { name: 'Portugal (+351)' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Spain (+34)' })).toBeInTheDocument()
  })

  it('tells the form when the country changes', async () => {
    const onCountryChange = renderSection()

    await userEvent.selectOptions(screen.getByLabelText('Country'), 'ES')

    expect(onCountryChange).toHaveBeenCalledExactlyOnceWith('ES')
  })

  it('does not tell the form when only the dial code changes', async () => {
    const onCountryChange = renderSection()

    await userEvent.selectOptions(screen.getByLabelText('Dial Code'), 'ES')

    expect(onCountryChange).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Country')).toHaveValue('PT')
  })

  it('keeps only the digits typed in the phone', async () => {
    renderSection()

    await userEvent.type(screen.getByLabelText('Phone'), '+351 91-2a3')

    expect(screen.getByLabelText('Phone')).toHaveValue('351912' + '3')
  })

  it('limits the phone to 15 digits', () => {
    renderSection()

    expect(screen.getByLabelText('Phone')).toHaveAttribute('maxlength', '15')
  })

  it('shows the validation message of each field', () => {
    renderSection({
      errors: {
        recipientName: { type: 'custom', message: 'Recipient name is required' },
        city: { type: 'custom', message: 'City is required' },
        phone: { type: 'custom', message: 'Enter a valid phone number' }
      }
    })

    expect(screen.getByText('Recipient name is required')).toBeInTheDocument()
    expect(screen.getByText('City is required')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid phone number')).toBeInTheDocument()
    expect(screen.getByLabelText('City')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Address Line 1')).toHaveAttribute('aria-invalid', 'false')
  })

  it('shows the error that comes from the server', () => {
    renderSection({ error: 'Address could not be verified' })

    expect(screen.getByRole('alert')).toHaveTextContent('Address could not be verified')
  })

  it('shows no alert when there is no error', () => {
    renderSection()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
