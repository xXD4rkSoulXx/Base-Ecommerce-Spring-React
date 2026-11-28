import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminDiscountCodeRow } from '@/components/row/admin/AdminDiscountCodeRow'
import type { AdminDiscountCodeResponse } from '@/types/admin/adminDiscountCode'
import { formatDate } from '@/utils/format'

const discountCode: AdminDiscountCodeResponse = {
  id: 3,
  code: 'SAVE15',
  discountPercentage: 15,
  active: true,
  orders: 9,
  createdAt: '2026-02-01T10:00:00Z'
}

const renderRow = (overrides: Partial<AdminDiscountCodeResponse> = {}, canEdit = true, isBusy = false) => {
  const onEdit = vi.fn()
  const onToggle = vi.fn()
  const target = { ...discountCode, ...overrides }

  render(
    <table>
      <tbody>
        <AdminDiscountCodeRow
          discountCode={target}
          canEdit={canEdit}
          isBusy={isBusy}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </tbody>
    </table>
  )

  return { onEdit, onToggle, target }
}

describe('AdminDiscountCodeRow', () => {
  it('shows the code, the discount, the number of orders and the date', () => {
    renderRow()

    expect(screen.getByText('SAVE15')).toBeInTheDocument()
    expect(screen.getByText('-15%')).toBeInTheDocument()
    expect(screen.getByText('9')).toBeInTheDocument()
    expect(screen.getByText(formatDate(discountCode.createdAt))).toBeInTheDocument()
  })

  it('shows an active code with the option to deactivate it', () => {
    renderRow()

    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deactivate' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Activate' })).not.toBeInTheDocument()
  })

  it('shows an inactive code with the option to activate it', () => {
    renderRow({ active: false })

    expect(screen.getByText('Inactive')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Activate' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument()
  })

  it('edits the code', async () => {
    const { onEdit, target } = renderRow()

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))

    expect(onEdit).toHaveBeenCalledExactlyOnceWith(target)
  })

  it('toggles the code', async () => {
    const { onToggle, target } = renderRow()

    await userEvent.click(screen.getByRole('button', { name: 'Deactivate' }))

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(target)
  })

  it('blocks the toggle but not the edit while busy', () => {
    renderRow({}, true, true)

    expect(screen.getByRole('button', { name: 'Deactivate' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled()
  })

  it('has no actions when the admin cannot edit', () => {
    renderRow({}, false)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
