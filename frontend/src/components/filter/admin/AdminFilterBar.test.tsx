import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminFilterBar } from '@/components/filter/admin/AdminFilterBar'
import { renderWithProviders } from '@/test/render'

const LocationDisplay = () => <p data-testid="location">{useLocation().search}</p>

const renderBar = (entry = '/') =>
  renderWithProviders(
    <>
      <AdminFilterBar searchPlaceholder="Search products">
        <span>extra filter</span>
      </AdminFilterBar>
      <LocationDisplay />
    </>,
    [entry]
  )

const location = () => screen.getByTestId('location').textContent

describe('AdminFilterBar', () => {
  it('shows the search field with the given placeholder and the extra filters', () => {
    renderBar()

    expect(screen.getByPlaceholderText('Search products')).toBeInTheDocument()
    expect(screen.getByText('extra filter')).toBeInTheDocument()
  })

  it('starts the search field with the text from the URL', () => {
    renderBar('/?q=jacket')

    expect(screen.getByLabelText('Search')).toHaveValue('jacket')
  })

  it('has no clear button when there are no filters', () => {
    renderBar()

    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  it('does not count the page and the page size as filters', () => {
    renderBar('/?page=2&size=20')

    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  it('shows the clear button when there is a filter', () => {
    renderBar('/?status=PAID')

    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument()
  })

  it('clears the search text and every filter but keeps the page size', async () => {
    renderBar('/?q=jacket&status=PAID&page=2&size=20')

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(screen.getByLabelText('Search')).toHaveValue('')
    expect(location()).toBe('?size=20')
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  it('searches when the form is submitted and goes back to the first page', async () => {
    renderBar('/?page=3&size=20')

    await userEvent.type(screen.getByLabelText('Search'), '  coat {Enter}')

    expect(location()).toBe('?size=20&q=coat')
  })
})
