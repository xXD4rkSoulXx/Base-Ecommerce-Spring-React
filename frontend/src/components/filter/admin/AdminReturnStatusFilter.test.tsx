import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminReturnStatusFilter } from '@/components/filter/admin/AdminReturnStatusFilter'
import { renderWithProviders } from '@/test/render'

const LocationDisplay = () => <p data-testid="location">{useLocation().search}</p>

const renderFilter = (entry = '/') =>
  renderWithProviders(
    <>
      <AdminReturnStatusFilter />
      <LocationDisplay />
    </>,
    [entry]
  )

const location = () => screen.getByTestId('location').textContent
const option = (name: string) => screen.getByRole('button', { name })

describe('AdminReturnStatusFilter', () => {
  it('offers all, to do and every return status', () => {
    renderFilter()

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'All',
      'To do',
      'Requested',
      'Approved',
      'Received',
      'Refunded',
      'Rejected'
    ])
  })

  it('marks "To do" when the URL has no status', () => {
    renderFilter()

    expect(option('To do')).toHaveAttribute('aria-pressed', 'true')
    expect(option('All')).toHaveAttribute('aria-pressed', 'false')
  })

  it('marks the status from the URL', () => {
    renderFilter('/?status=APPROVED')

    expect(option('Approved')).toHaveAttribute('aria-pressed', 'true')
    expect(option('To do')).toHaveAttribute('aria-pressed', 'false')
  })

  it('writes the chosen status to the URL and moves the mark', async () => {
    renderFilter()

    await userEvent.click(option('Refunded'))

    expect(location()).toBe('?status=REFUNDED')
    expect(option('Refunded')).toHaveAttribute('aria-pressed', 'true')
    expect(option('To do')).toHaveAttribute('aria-pressed', 'false')
  })

  it('writes ALL when "All" is chosen, so it is not confused with the default', async () => {
    renderFilter('/?status=APPROVED')

    await userEvent.click(option('All'))

    expect(location()).toBe('?status=ALL')
    expect(option('All')).toHaveAttribute('aria-pressed', 'true')
  })

  it('goes back to the first page and keeps the other filters', async () => {
    renderFilter('/?q=coat&page=3')

    await userEvent.click(option('Received'))

    expect(location()).toBe('?q=coat&status=RECEIVED')
  })
})
