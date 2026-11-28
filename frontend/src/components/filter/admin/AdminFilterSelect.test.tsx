import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminFilterSelect, type FilterOption } from '@/components/filter/admin/AdminFilterSelect'
import { renderWithProviders } from '@/test/render'

const options: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'TODO', label: 'To do' },
  { value: 'PAID', label: 'Paid' }
]

const LocationDisplay = () => <p data-testid="location">{useLocation().search}</p>

const renderSelect = (entry = '/', defaultValue?: string) =>
  renderWithProviders(
    <>
      <AdminFilterSelect param="status" label="Status" options={options} defaultValue={defaultValue} />
      <LocationDisplay />
    </>,
    [entry]
  )

const location = () => screen.getByTestId('location').textContent

describe('AdminFilterSelect', () => {
  it('lists every option under the given label', () => {
    renderSelect()

    const select = screen.getByRole('combobox', { name: 'Status' })

    expect(select).toBeInTheDocument()
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['All', 'To do', 'Paid'])
  })

  it('selects the first option when there is no value and no default', () => {
    renderSelect()

    expect(screen.getByLabelText('Status')).toHaveValue('')
  })

  it('selects the default value when the URL has none', () => {
    renderSelect('/', 'TODO')

    expect(screen.getByLabelText('Status')).toHaveValue('TODO')
  })

  it('prefers the value from the URL over the default', () => {
    renderSelect('/?status=PAID', 'TODO')

    expect(screen.getByLabelText('Status')).toHaveValue('PAID')
  })

  it('writes the chosen option to the URL', async () => {
    renderSelect()

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'PAID')

    expect(location()).toBe('?status=PAID')
  })

  it('removes the parameter when the empty option is chosen', async () => {
    renderSelect('/?status=PAID')

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'All')

    expect(location()).toBe('')
  })

  it('goes back to the first page and keeps the other filters', async () => {
    renderSelect('/?q=coat&page=4')

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'PAID')

    expect(location()).toBe('?q=coat&status=PAID')
  })
})
