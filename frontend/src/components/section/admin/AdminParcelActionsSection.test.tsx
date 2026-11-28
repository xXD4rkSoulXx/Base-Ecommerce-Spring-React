import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminParcelActionsSection } from '@/components/section/admin/AdminParcelActionsSection'
import type { ShipmentStatus } from '@/types/order'

const renderSection = (actions: ShipmentStatus[], disabled = false) => {
  const onChange = vi.fn()

  render(<AdminParcelActionsSection actions={actions} disabled={disabled} onChange={onChange} />)

  return onChange
}

describe('AdminParcelActionsSection', () => {
  it('shows nothing when there are no actions', () => {
    renderSection([])

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('names each action', () => {
    renderSection(['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILURE'])

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Shipped',
      'Out for delivery',
      'Delivered',
      'Delivery failed'
    ])
  })

  it.each([
    ['Shipped', 'IN_TRANSIT'],
    ['Out for delivery', 'OUT_FOR_DELIVERY'],
    ['Delivered', 'DELIVERED'],
    ['Delivery failed', 'FAILURE']
  ] as const)('reports %s as %s', async (label, status) => {
    const onChange = renderSection(['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILURE'])

    await userEvent.click(screen.getByRole('button', { name: label }))

    expect(onChange).toHaveBeenCalledExactlyOnceWith(status)
  })

  it('shows the failure action in pink and the others in cyan', () => {
    renderSection(['DELIVERED', 'FAILURE'])

    expect(screen.getByRole('button', { name: 'Delivery failed' })).toHaveClass('text-neon-pink')
    expect(screen.getByRole('button', { name: 'Delivered' })).toHaveClass('text-neon-cyan')
  })

  it('blocks every action while disabled', async () => {
    const onChange = renderSection(['IN_TRANSIT', 'DELIVERED'], true)

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled()
    }
    await userEvent.click(screen.getByRole('button', { name: 'Delivered' }))
    expect(onChange).not.toHaveBeenCalled()
  })
})
