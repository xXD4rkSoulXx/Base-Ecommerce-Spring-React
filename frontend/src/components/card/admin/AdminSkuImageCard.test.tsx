import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminSkuImageCard } from '@/components/card/admin/AdminSkuImageCard'
import type { AdminProductSkuImageResponse } from '@/types/admin/adminProductSkuImage'

const buildImage = (overrides: Partial<AdminProductSkuImageResponse> = {}): AdminProductSkuImageResponse => ({
  id: 9,
  path: '/img/black-1.webp',
  skuCover: false,
  productCover: false,
  ...overrides
})

const renderCard = (image = buildImage(), isBusy = false) => {
  const onSetSkuCover = vi.fn()
  const onSetProductCover = vi.fn()
  const onRemove = vi.fn()

  render(
    <AdminSkuImageCard
      image={image}
      alt="Rain Jacket black"
      isBusy={isBusy}
      onSetSkuCover={onSetSkuCover}
      onSetProductCover={onSetProductCover}
      onRemove={onRemove}
    />
  )

  return { onSetSkuCover, onSetProductCover, onRemove }
}

describe('AdminSkuImageCard', () => {
  it('shows the image with its alt text', () => {
    renderCard()

    expect(screen.getByRole('img', { name: 'Rain Jacket black' })).toHaveAttribute('src', '/img/black-1.webp')
  })

  it('offers to make the image a cover when it is not one', () => {
    renderCard()

    expect(screen.queryByText('Variant cover')).not.toBeInTheDocument()
    expect(screen.queryByText('Product cover')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Set as variant cover' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Set as product cover' })).toBeInTheDocument()
  })

  it('marks the variant cover and does not offer to set it again', () => {
    renderCard(buildImage({ skuCover: true }))

    expect(screen.getByText('Variant cover')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Set as variant cover' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Set as product cover' })).toBeInTheDocument()
  })

  it('marks the product cover and does not offer to set it again', () => {
    renderCard(buildImage({ productCover: true }))

    expect(screen.getByText('Product cover')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Set as product cover' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Set as variant cover' })).toBeInTheDocument()
  })

  it('calls the right action with the image id', async () => {
    const { onSetSkuCover, onSetProductCover, onRemove } = renderCard()

    await userEvent.click(screen.getByRole('button', { name: 'Set as variant cover' }))
    await userEvent.click(screen.getByRole('button', { name: 'Set as product cover' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))

    expect(onSetSkuCover).toHaveBeenCalledWith(9)
    expect(onSetProductCover).toHaveBeenCalledWith(9)
    expect(onRemove).toHaveBeenCalledWith(9)
  })

  it('disables every action while busy', () => {
    renderCard(buildImage(), true)

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled()
    }
  })
})
