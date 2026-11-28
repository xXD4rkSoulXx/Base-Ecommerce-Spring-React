import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminProductForm } from '@/components/form/admin/AdminProductForm'
import type { AdminProductDetailsResponse } from '@/types/admin/adminProduct'

const product: AdminProductDetailsResponse = {
  id: 5,
  ref: 'JKT-01',
  name: 'Rain Jacket',
  description: 'Waterproof shell',
  price: 49.9,
  discountPercentage: 10,
  category: 'OUTERWEAR',
  featuredSlot: 'LEFT',
  active: true
}

interface Options {
  product?: AdminProductDetailsResponse
  isPending?: boolean
  error?: string | null
  disabled?: boolean
}

const renderForm = ({ product: target, isPending = false, error = null, disabled }: Options = {}) => {
  const onSubmit = vi.fn()

  render(
    <AdminProductForm
      product={target}
      submitLabel="Save product"
      isPending={isPending}
      error={error}
      disabled={disabled}
      onSubmit={onSubmit}
    />
  )

  return onSubmit
}

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Save product' }))

const fillRequired = async () => {
  await userEvent.type(screen.getByLabelText('Ref'), 'JKT-02')
  await userEvent.type(screen.getByLabelText('Name'), 'Wind Jacket')
  await userEvent.type(screen.getByLabelText('Description'), 'Light shell')
  await userEvent.type(screen.getByLabelText('Price (€)'), '29.90')
  await userEvent.selectOptions(screen.getByLabelText('Category'), 'TOPS')
}

describe('AdminProductForm', () => {
  describe('creating', () => {
    it('starts empty with no discount and no featured slot', () => {
      renderForm()

      expect(screen.getByLabelText('Ref')).toHaveValue('')
      expect(screen.getByLabelText('Name')).toHaveValue('')
      expect(screen.getByLabelText('Description')).toHaveValue('')
      expect(screen.getByLabelText('Price (€)')).toHaveValue('')
      expect(screen.getByLabelText('Discount (%)')).toHaveValue(0)
      expect(screen.getByLabelText('Category')).toHaveValue('')
      expect(screen.getByLabelText('Featured on the home page')).toHaveValue('')
    })

    it('offers the six categories', () => {
      renderForm()

      const options = within(screen.getByLabelText('Category')).getAllByRole('option')

      expect(options.map((option) => option.textContent)).toEqual([
        'Select a category',
        'Outerwear',
        'Tops',
        'Bottoms',
        'Footwear',
        'Underwear',
        'Accessories'
      ])
    })

    it('offers none, left and right as featured slots', () => {
      renderForm()

      const options = within(screen.getByLabelText('Featured on the home page')).getAllByRole('option')

      expect(options.map((option) => option.textContent)).toEqual(['None', 'Left', 'Right'])
    })

    it('asks for every required field and sends nothing when the form is empty', async () => {
      const onSubmit = renderForm()

      await submit()

      expect(await screen.findByText('Ref is required')).toBeInTheDocument()
      expect(screen.getByText('Name is required')).toBeInTheDocument()
      expect(screen.getByText('Description is required')).toBeInTheDocument()
      expect(screen.getByText(/^Price must be between 0.01 and 99999.99/)).toBeInTheDocument()
      expect(screen.getByText('Select a category', { selector: 'p' })).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('sends the product with the price as a number, the ref in capitals and no featured slot', async () => {
      const onSubmit = renderForm()
      await fillRequired()

      await submit()

      await screen.findByRole('button', { name: 'Save product' })
      expect(onSubmit).toHaveBeenCalledWith({
        ref: 'JKT-02',
        name: 'Wind Jacket',
        description: 'Light shell',
        price: 29.9,
        discountPercentage: 0,
        category: 'TOPS',
        featuredSlot: undefined
      })
    })

    it('turns the ref into capitals and trims the text', async () => {
      const onSubmit = renderForm()
      await fillRequired()
      await userEvent.clear(screen.getByLabelText('Ref'))
      await userEvent.type(screen.getByLabelText('Ref'), '  jkt-9  ')
      await userEvent.clear(screen.getByLabelText('Name'))
      await userEvent.type(screen.getByLabelText('Name'), '  Wind Jacket  ')

      await submit()

      await screen.findByRole('button', { name: 'Save product' })
      expect(onSubmit.mock.calls[0][0]).toMatchObject({ ref: 'JKT-9', name: 'Wind Jacket' })
    })

    it('accepts a comma as the decimal separator', async () => {
      const onSubmit = renderForm()
      await fillRequired()
      await userEvent.clear(screen.getByLabelText('Price (€)'))
      await userEvent.type(screen.getByLabelText('Price (€)'), '49,90')

      await submit()

      await screen.findByRole('button', { name: 'Save product' })
      expect(onSubmit.mock.calls[0][0].price).toBe(49.9)
    })

    it('sends the featured slot that was chosen', async () => {
      const onSubmit = renderForm()
      await fillRequired()
      await userEvent.selectOptions(screen.getByLabelText('Featured on the home page'), 'RIGHT')

      await submit()

      await screen.findByRole('button', { name: 'Save product' })
      expect(onSubmit.mock.calls[0][0].featuredSlot).toBe('RIGHT')
    })

    it.each(['30.999', '0', '0.00', '-5', '100000', 'abc'])('rejects the price "%s"', async (price) => {
      const onSubmit = renderForm()
      await fillRequired()
      await userEvent.clear(screen.getByLabelText('Price (€)'))
      await userEvent.type(screen.getByLabelText('Price (€)'), price)

      await submit()

      expect(await screen.findByText(/^Price must be between 0.01 and 99999.99/)).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('rejects a ref with characters other than letters, numbers and dashes', async () => {
      const onSubmit = renderForm()
      await fillRequired()
      await userEvent.clear(screen.getByLabelText('Ref'))
      await userEvent.type(screen.getByLabelText('Ref'), 'JKT 01')

      await submit()

      expect(await screen.findByText('Ref can only contain letters, numbers and dashes')).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('rejects a discount above 100', async () => {
      const onSubmit = renderForm()
      await fillRequired()
      await userEvent.clear(screen.getByLabelText('Discount (%)'))
      await userEvent.type(screen.getByLabelText('Discount (%)'), '101')

      await submit()

      expect(await screen.findByText('Discount must be a whole number between 0 and 100')).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })
  })

  describe('editing', () => {
    it('shows the values of the product', () => {
      renderForm({ product })

      expect(screen.getByLabelText('Ref')).toHaveValue('JKT-01')
      expect(screen.getByLabelText('Name')).toHaveValue('Rain Jacket')
      expect(screen.getByLabelText('Description')).toHaveValue('Waterproof shell')
      expect(screen.getByLabelText('Price (€)')).toHaveValue('49.9')
      expect(screen.getByLabelText('Discount (%)')).toHaveValue(10)
      expect(screen.getByLabelText('Category')).toHaveValue('OUTERWEAR')
      expect(screen.getByLabelText('Featured on the home page')).toHaveValue('LEFT')
    })

    it('sends the changes', async () => {
      const onSubmit = renderForm({ product })
      await userEvent.clear(screen.getByLabelText('Name'))
      await userEvent.type(screen.getByLabelText('Name'), 'Storm Jacket')

      await submit()

      await screen.findByRole('button', { name: 'Save product' })
      expect(onSubmit).toHaveBeenCalledWith({
        ref: 'JKT-01',
        name: 'Storm Jacket',
        description: 'Waterproof shell',
        price: 49.9,
        discountPercentage: 10,
        category: 'OUTERWEAR',
        featuredSlot: 'LEFT'
      })
    })

    it('starts with no featured slot when the product has none', () => {
      renderForm({ product: { ...product, featuredSlot: undefined } })

      expect(screen.getByLabelText('Featured on the home page')).toHaveValue('')
    })
  })

  it('shows the error that comes from the server', () => {
    renderForm({ error: 'Ref already exists' })

    expect(screen.getByRole('alert')).toHaveTextContent('Ref already exists')
  })

  it('blocks the button while it is saving', () => {
    renderForm({ isPending: true })

    expect(screen.getByRole('button', { name: 'Save product' })).toBeDisabled()
  })

  it('locks every field and hides the button when it is disabled', () => {
    renderForm({ product, disabled: true })

    expect(screen.getByLabelText('Ref')).toBeDisabled()
    expect(screen.getByLabelText('Name')).toBeDisabled()
    expect(screen.getByLabelText('Description')).toBeDisabled()
    expect(screen.getByLabelText('Price (€)')).toBeDisabled()
    expect(screen.getByLabelText('Discount (%)')).toBeDisabled()
    expect(screen.getByLabelText('Category')).toBeDisabled()
    expect(screen.getByLabelText('Featured on the home page')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Save product' })).not.toBeInTheDocument()
  })
})
