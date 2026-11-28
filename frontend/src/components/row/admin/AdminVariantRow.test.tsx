import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminVariantRow } from '@/components/row/admin/AdminVariantRow'
import { renderWithProviders } from '@/test/render'
import type { AdminProductSkuResponse } from '@/types/admin/adminProductSku'

const variant: AdminProductSkuResponse = {
  id: 5,
  size: 'M',
  color: 'BLACK',
  stock: 14,
  weightGrams: 900,
  lengthCm: 38,
  widthCm: 30,
  heightCm: 8,
  discountPercentage: 0,
  active: true
}

interface Options {
  canEdit?: boolean
  canViewStock?: boolean
  isBusy?: boolean
}

const renderRow = (overrides: Partial<AdminProductSkuResponse> = {}, options: Options = {}) => {
  const { canEdit = true, canViewStock = true, isBusy = false } = options
  const handlers = { onImages: vi.fn(), onEdit: vi.fn(), onArchive: vi.fn(), onRestore: vi.fn() }
  const target = { ...variant, ...overrides }

  const view = renderWithProviders(
    <table>
      <tbody>
        <AdminVariantRow
          variant={target}
          productRef="JKT-01"
          canEdit={canEdit}
          canViewStock={canViewStock}
          isBusy={isBusy}
          {...handlers}
        />
      </tbody>
    </table>
  )

  return { ...handlers, target, ...view }
}

describe('AdminVariantRow', () => {
  it('shows the size, the colour, the stock, the weight and the dimensions', () => {
    renderRow()

    expect(screen.getByText('M · BLACK')).toBeInTheDocument()
    expect(screen.getByText('14')).toBeInTheDocument()
    expect(screen.getByText('900 g')).toBeInTheDocument()
    expect(screen.getByText('38 × 30 × 8 cm')).toBeInTheDocument()
  })

  it('shows the cover only when there is one', () => {
    const { container } = renderRow({ cover: '/img/a.webp' })

    expect(container.querySelector('img')).toHaveAttribute('src', '/img/a.webp')
  })

  it('shows a dash when there is no discount', () => {
    renderRow()

    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('shows the discount when there is one', () => {
    renderRow({ discountPercentage: 10 })

    expect(screen.getByText('-10%')).toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
  })

  it('links to the stock of the product when the admin can view stock', () => {
    renderRow()

    expect(screen.getByRole('link', { name: /Manage/ })).toHaveAttribute('href', '/admin/stock?q=JKT-01')
  })

  it('has no stock link when the admin cannot view stock', () => {
    renderRow({}, { canViewStock: false })

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('does not mark an active variant as archived', () => {
    renderRow()

    expect(screen.queryByText('Archived')).not.toBeInTheDocument()
  })

  it('marks an archived variant', () => {
    renderRow({ active: false })

    expect(screen.getByText('Archived')).toBeInTheDocument()
  })

  it('opens the images', async () => {
    const { onImages, target } = renderRow()

    await userEvent.click(screen.getByRole('button', { name: 'Images' }))

    expect(onImages).toHaveBeenCalledExactlyOnceWith(target)
  })

  it('edits the variant', async () => {
    const { onEdit, target } = renderRow()

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))

    expect(onEdit).toHaveBeenCalledExactlyOnceWith(target)
  })

  it('archives an active variant', async () => {
    const { onArchive, target } = renderRow()

    await userEvent.click(screen.getByRole('button', { name: 'Archive' }))

    expect(onArchive).toHaveBeenCalledExactlyOnceWith(target)
    expect(screen.queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument()
  })

  it('restores an archived variant', async () => {
    const { onRestore, target } = renderRow({ active: false })

    await userEvent.click(screen.getByRole('button', { name: 'Restore' }))

    expect(onRestore).toHaveBeenCalledExactlyOnceWith(target)
    expect(screen.queryByRole('button', { name: 'Archive' })).not.toBeInTheDocument()
  })

  it('blocks archive and restore but not edit or images while busy', () => {
    renderRow({}, { isBusy: true })

    expect(screen.getByRole('button', { name: 'Archive' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Images' })).toBeEnabled()
  })

  it('has no buttons when the admin cannot edit', () => {
    renderRow({}, { canEdit: false })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
