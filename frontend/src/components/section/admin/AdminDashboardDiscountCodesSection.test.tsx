import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminDashboardDiscountCodesSection } from '@/components/section/admin/AdminDashboardDiscountCodesSection'

describe('AdminDashboardDiscountCodesSection', () => {
  it('shows each code with its number of orders', () => {
    render(
      <AdminDashboardDiscountCodesSection
        codes={[
          { code: 'SAVE10', orders: 3 },
          { code: 'WELCOME', orders: 1 }
        ]}
      />
    )

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('SAVE10')).toBeInTheDocument()
    expect(screen.getByText('3 orders')).toBeInTheDocument()
    expect(screen.getByText('WELCOME')).toBeInTheDocument()
    expect(screen.getByText('1 order')).toBeInTheDocument()
  })
})
