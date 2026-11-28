import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminInfoCard } from '@/components/card/admin/AdminInfoCard'

describe('AdminInfoCard', () => {
  it('shows the label and the value', () => {
    render(<AdminInfoCard label="Customer">Ana Costa</AdminInfoCard>)

    expect(screen.getByText('Customer')).toBeInTheDocument()
    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
  })

  it('applies the given class name to the value', () => {
    render(
      <AdminInfoCard label="Status" valueClassName="text-neon-pink">
        Paid
      </AdminInfoCard>
    )

    expect(screen.getByText('Paid')).toHaveClass('text-neon-pink')
  })
})
