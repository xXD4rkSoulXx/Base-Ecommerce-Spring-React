import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse, delay } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CancelOrderDialog } from '@/components/dialog/CancelOrderDialog'
import { priceText } from '@/test/format'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { OrderDetailsResponse } from '@/types/order'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const order = { id: 5, totalAmount: 120 } as OrderDetailsResponse

let cancelCalls = 0

const renderDialog = () => {
  const onClose = vi.fn()

  renderWithProviders(<CancelOrderDialog order={order} onClose={onClose} />)

  return onClose
}

describe('CancelOrderDialog', () => {
  beforeEach(() => {
    cancelCalls = 0
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
  })

  it('shows the order and how much will be refunded', () => {
    renderDialog()

    expect(screen.getByRole('heading', { name: 'Order #5' })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`You will be refunded ${priceText(120)}`))).toBeInTheDocument()
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument()
  })

  it('closes without canceling when the user keeps the order', async () => {
    server.use(
      http.post(apiUrl('/api/orders/5/cancel'), () => {
        cancelCalls += 1

        return new HttpResponse(null, { status: 204 })
      })
    )
    const onClose = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Keep order' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(cancelCalls).toBe(0)
  })

  it('cancels the order, confirms with a message and closes', async () => {
    server.use(
      http.post(apiUrl('/api/orders/5/cancel'), () => {
        cancelCalls += 1

        return new HttpResponse(null, { status: 204 })
      })
    )
    const onClose = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel order' }))

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(cancelCalls).toBe(1)
    expect(toast.success).toHaveBeenCalledWith('Order canceled')
  })

  it('shows the server message and stays open when the cancel fails', async () => {
    server.use(
      http.post(apiUrl('/api/orders/5/cancel'), () =>
        HttpResponse.json({ message: 'The order has already shipped' }, { status: 409 })
      )
    )
    const onClose = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel order' }))

    expect(await screen.findByText('The order has already shipped')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows a generic message when the server gives none', async () => {
    server.use(http.post(apiUrl('/api/orders/5/cancel'), () => new HttpResponse(null, { status: 500 })))
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel order' }))

    expect(await screen.findByText('Could not cancel the order')).toBeInTheDocument()
  })

  it('disables both buttons while the order is being canceled', async () => {
    server.use(
      http.post(apiUrl('/api/orders/5/cancel'), async () => {
        await delay(100)

        return new HttpResponse(null, { status: 204 })
      })
    )
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel order' }))

    expect(await screen.findByRole('button', { name: 'Canceling...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Keep order' })).toBeDisabled()
  })
})
