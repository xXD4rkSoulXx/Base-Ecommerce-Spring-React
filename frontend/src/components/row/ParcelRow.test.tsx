import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { ParcelRow } from '@/components/row/ParcelRow'
import type { OrderItemResponse, OrderShipmentResponse } from '@/types/order'
import { formatDateTime } from '@/utils/format'

const orderItems: OrderItemResponse[] = [
  {
    id: 11,
    ref: 'REF-11',
    productName: 'Rain Jacket',
    color: 'BLACK',
    size: 'M',
    quantity: 2,
    unitPrice: 50,
    lineTotal: 100,
    returnableQuantity: 2
  }
]

const shipment = (overrides: Partial<OrderShipmentResponse> = {}): OrderShipmentResponse => ({
  id: 1,
  trackingNumber: 'TRK123',
  status: 'IN_TRANSIT',
  items: [{ orderItemId: 11, quantity: 2 }],
  events: [],
  ...overrides
})

const renderRow = (overrides: Partial<OrderShipmentResponse> = {}, index = 0, actions?: ReactNode) =>
  render(<ParcelRow shipment={shipment(overrides)} index={index} orderItems={orderItems} actions={actions} />)

const boxButton = (number = 1) => screen.getByRole('button', { name: `Box ${number}` })
const trackingButton = () => screen.getByRole('button', { name: /TRK123/ })
const open = () => userEvent.click(boxButton())

describe('ParcelRow', () => {
  it('numbers the box from one', () => {
    renderRow({}, 2)

    expect(boxButton(3)).toBeInTheDocument()
  })

  it('shows the status and the tracking number', () => {
    renderRow()

    expect(screen.getByText('In transit')).toBeInTheDocument()
    expect(screen.getByText('TRK123')).toBeInTheDocument()
  })

  it('shows a dash when there is no tracking number yet', () => {
    renderRow({ trackingNumber: undefined })

    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('starts closed', () => {
    renderRow()

    expect(boxButton()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Tracking')).not.toBeInTheDocument()
  })

  it('opens by clicking the box name', async () => {
    renderRow()

    await open()

    expect(boxButton()).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Tracking')).toBeInTheDocument()
  })

  it('opens by clicking the tracking number and closes again', async () => {
    renderRow()

    await userEvent.click(trackingButton())
    expect(screen.getByText('Tracking')).toBeInTheDocument()

    await userEvent.click(trackingButton())
    expect(screen.queryByText('Tracking')).not.toBeInTheDocument()
  })

  it('lists what is inside the box with the quantity', async () => {
    renderRow()

    await open()

    expect(screen.getByText('Contents')).toBeInTheDocument()
    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.getByText('M · BLACK')).toBeInTheDocument()
    expect(screen.getByText('× 2')).toBeInTheDocument()
  })

  it('skips the content that is not part of the order', async () => {
    renderRow({ items: [{ orderItemId: 99, quantity: 1 }] })

    await open()

    expect(screen.queryByText('× 1')).not.toBeInTheDocument()
  })

  it('hides the contents section when the box has no items', async () => {
    renderRow({ items: [] })

    await open()

    expect(screen.queryByText('Contents')).not.toBeInTheDocument()
  })

  it('says there are no tracking events', async () => {
    renderRow()

    await open()

    expect(screen.getByText('No tracking events')).toBeInTheDocument()
  })

  it('lists the tracking events with the newest first', async () => {
    renderRow({
      events: [
        { status: 'PRE_TRANSIT', description: 'Parcel collected', occurredAt: '2026-03-06T08:00:00Z' },
        {
          status: 'DELIVERED',
          description: 'Parcel delivered to recipient',
          location: 'Lisboa',
          occurredAt: '2026-03-08T15:00:00Z'
        }
      ]
    })

    await open()

    const descriptions = screen.getAllByText(/^Parcel /).map((element) => element.textContent)

    expect(descriptions).toEqual(['Parcel delivered to recipient', 'Parcel collected'])
    expect(screen.getByText('Lisboa')).toBeInTheDocument()
    expect(screen.getByText(formatDateTime('2026-03-08T15:00:00Z'))).toBeInTheDocument()
  })

  it('shows the actions it receives', () => {
    renderRow({}, 0, <button type="button">Mark delivered</button>)

    expect(screen.getByRole('button', { name: 'Mark delivered' })).toBeInTheDocument()
  })
})
