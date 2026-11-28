import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminDashboardPeriodFilter } from '@/components/filter/admin/AdminDashboardPeriodFilter'
import { renderWithProviders } from '@/test/render'

const LocationDisplay = () => <p data-testid="location">{useLocation().search}</p>

const renderFilter = (entry = '/') =>
  renderWithProviders(
    <>
      <AdminDashboardPeriodFilter />
      <LocationDisplay />
    </>,
    [entry]
  )

const location = () => screen.getByTestId('location').textContent
const period = (days: number) => screen.getByRole('button', { name: `${days} days` })

describe('AdminDashboardPeriodFilter', () => {
  it('offers 7, 30 and 90 days', () => {
    renderFilter()

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['7 days', '30 days', '90 days'])
  })

  it('marks the default period when the URL has none', () => {
    renderFilter()

    expect(period(30)).toHaveAttribute('aria-pressed', 'true')
    expect(period(7)).toHaveAttribute('aria-pressed', 'false')
    expect(period(90)).toHaveAttribute('aria-pressed', 'false')
  })

  it('marks the period from the URL', () => {
    renderFilter('/?days=90')

    expect(period(90)).toHaveAttribute('aria-pressed', 'true')
    expect(period(30)).toHaveAttribute('aria-pressed', 'false')
  })

  it('falls back to the default period when the URL has an invalid one', () => {
    renderFilter('/?days=15')

    expect(period(30)).toHaveAttribute('aria-pressed', 'true')
  })

  it('writes the chosen period to the URL', async () => {
    renderFilter()

    await userEvent.click(period(7))

    expect(location()).toBe('?days=7')
    expect(period(7)).toHaveAttribute('aria-pressed', 'true')
  })
})
