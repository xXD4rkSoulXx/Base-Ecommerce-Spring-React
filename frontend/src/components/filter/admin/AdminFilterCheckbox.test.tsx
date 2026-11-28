import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminFilterCheckbox } from '@/components/filter/admin/AdminFilterCheckbox'
import { renderWithProviders } from '@/test/render'

const LocationDisplay = () => <p data-testid="location">{useLocation().search}</p>

const renderCheckbox = (entry = '/') =>
  renderWithProviders(
    <>
      <AdminFilterCheckbox param="lowStock">Low stock</AdminFilterCheckbox>
      <LocationDisplay />
    </>,
    [entry]
  )

const location = () => screen.getByTestId('location').textContent

describe('AdminFilterCheckbox', () => {
  it('shows the label', () => {
    renderCheckbox()

    expect(screen.getByRole('checkbox', { name: 'Low stock' })).toBeInTheDocument()
  })

  it('is unchecked when the parameter is missing', () => {
    renderCheckbox()

    expect(screen.getByRole('checkbox')).not.toBeChecked()
  })

  it('is checked when the parameter is true', () => {
    renderCheckbox('/?lowStock=true')

    expect(screen.getByRole('checkbox')).toBeChecked()
  })

  it('is unchecked for any other value', () => {
    renderCheckbox('/?lowStock=false')

    expect(screen.getByRole('checkbox')).not.toBeChecked()
  })

  it('sets the parameter to true when checked and goes back to the first page', async () => {
    renderCheckbox('/?page=3')

    await userEvent.click(screen.getByRole('checkbox'))

    expect(location()).toBe('?lowStock=true')
  })

  it('removes the parameter when unchecked instead of writing false', async () => {
    renderCheckbox('/?lowStock=true&q=coat')

    await userEvent.click(screen.getByRole('checkbox'))

    expect(location()).toBe('?q=coat')
  })
})
