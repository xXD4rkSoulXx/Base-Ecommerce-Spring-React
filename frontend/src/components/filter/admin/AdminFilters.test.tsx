import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminAuditLogFilters } from '@/components/filter/admin/AdminAuditLogFilters'
import { AdminDiscountCodeFilters } from '@/components/filter/admin/AdminDiscountCodeFilters'
import { AdminOrderFilters } from '@/components/filter/admin/AdminOrderFilters'
import { AdminProductFilters } from '@/components/filter/admin/AdminProductFilters'
import { AdminReviewFilters } from '@/components/filter/admin/AdminReviewFilters'
import { AdminStockFilters } from '@/components/filter/admin/AdminStockFilters'
import { renderWithProviders } from '@/test/render'

const LocationDisplay = () => <p data-testid="location">{useLocation().search}</p>

const location = () => screen.getByTestId('location').textContent

const renderFilters = (filters: ReactElement, entry = '/') =>
  renderWithProviders(
    <>
      {filters}
      <LocationDisplay />
    </>,
    [entry]
  )

describe('AdminAuditLogFilters', () => {
  it('searches by user or item', () => {
    renderFilters(<AdminAuditLogFilters />)

    expect(screen.getByPlaceholderText('Search by user or item…')).toBeInTheDocument()
  })

  it('filters by entity type', async () => {
    renderFilters(<AdminAuditLogFilters />)

    await userEvent.selectOptions(screen.getByLabelText('Entity type'), 'Discount code')

    expect(location()).toBe('?entityType=DISCOUNT_CODE')
  })

  it('filters by action', async () => {
    renderFilters(<AdminAuditLogFilters />)

    await userEvent.selectOptions(screen.getByLabelText('Action'), 'Stock adjusted')

    expect(location()).toBe('?action=STOCK_ADJUSTED')
  })

  it('combines both filters', async () => {
    renderFilters(<AdminAuditLogFilters />)

    await userEvent.selectOptions(screen.getByLabelText('Entity type'), 'Product')
    await userEvent.selectOptions(screen.getByLabelText('Action'), 'Created')

    expect(location()).toBe('?entityType=PRODUCT&action=CREATED')
  })
})

describe('AdminDiscountCodeFilters', () => {
  it('searches by code', () => {
    renderFilters(<AdminDiscountCodeFilters />)

    expect(screen.getByPlaceholderText('Search by code…')).toBeInTheDocument()
  })

  it.each([
    ['Active', '?active=true'],
    ['Inactive', '?active=false']
  ])('filters by %s', async (option, expected) => {
    renderFilters(<AdminDiscountCodeFilters />)

    await userEvent.selectOptions(screen.getByLabelText('Status'), option)

    expect(location()).toBe(expected)
  })
})

describe('AdminOrderFilters', () => {
  it('searches by order number, email or name', () => {
    renderFilters(<AdminOrderFilters />)

    expect(screen.getByPlaceholderText('Search by order #, email or name…')).toBeInTheDocument()
  })

  it('starts on "To do" when the URL has no status', () => {
    renderFilters(<AdminOrderFilters />)

    expect(screen.getByLabelText('Status')).toHaveValue('TODO')
  })

  it('keeps the status from the URL', () => {
    renderFilters(<AdminOrderFilters />, '/?status=SHIPPED')

    expect(screen.getByLabelText('Status')).toHaveValue('SHIPPED')
  })

  it.each([
    ['All statuses', '?status=ALL'],
    ['Paid', '?status=PAID'],
    ['Shipped', '?status=SHIPPED']
  ])('filters by %s', async (option, expected) => {
    renderFilters(<AdminOrderFilters />)

    await userEvent.selectOptions(screen.getByLabelText('Status'), option)

    expect(location()).toBe(expected)
  })
})

describe('AdminProductFilters', () => {
  it('searches by name or ref', () => {
    renderFilters(<AdminProductFilters />)

    expect(screen.getByPlaceholderText('Search by name or ref…')).toBeInTheDocument()
  })

  it('filters by category', async () => {
    renderFilters(<AdminProductFilters />)

    await userEvent.selectOptions(screen.getByLabelText('Category'), 'Footwear')

    expect(location()).toBe('?category=FOOTWEAR')
  })

  it('filters by low stock', async () => {
    renderFilters(<AdminProductFilters />)

    await userEvent.click(screen.getByRole('checkbox', { name: 'Low stock' }))

    expect(location()).toBe('?lowStock=true')
  })
})

describe('AdminReviewFilters', () => {
  it('searches by product, customer or title', () => {
    renderFilters(<AdminReviewFilters />)

    expect(screen.getByPlaceholderText('Search by product, customer or title…')).toBeInTheDocument()
  })

  it.each([
    ['Visible', '?hidden=false'],
    ['Hidden', '?hidden=true']
  ])('filters by %s', async (option, expected) => {
    renderFilters(<AdminReviewFilters />)

    await userEvent.selectOptions(screen.getByLabelText('Visibility'), option)

    expect(location()).toBe(expected)
  })
})

describe('AdminStockFilters', () => {
  it('searches by product name or ref', () => {
    renderFilters(<AdminStockFilters />)

    expect(screen.getByPlaceholderText('Search by product name or ref…')).toBeInTheDocument()
  })

  it('filters by low stock', async () => {
    renderFilters(<AdminStockFilters />)

    await userEvent.click(screen.getByRole('checkbox', { name: 'Low stock' }))

    expect(location()).toBe('?lowStock=true')
  })
})
