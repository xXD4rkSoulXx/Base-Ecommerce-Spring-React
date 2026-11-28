import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminStockDialog } from '@/components/dialog/admin/AdminStockDialog'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { AdminStockItemResponse } from '@/types/admin/adminStock'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const item = {
  skuId: 3,
  productName: 'Rain Jacket',
  size: 'M',
  color: 'BLACK',
  stock: 5
} as AdminStockItemResponse

const AMOUNT_MESSAGE = 'Enter a whole number between -100000 and 100000'

let requestBody: unknown
let requestedPath: string | null

const renderDialog = () => {
  const onClose = vi.fn()

  renderWithProviders(<AdminStockDialog item={item} onClose={onClose} />)

  return onClose
}

const amountInput = () => screen.getByLabelText('Amount to adjust the stock by')
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

describe('AdminStockDialog', () => {
  beforeEach(() => {
    requestBody = undefined
    requestedPath = null
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    server.use(
      http.post(apiUrl('/api/admin/stock/3/adjustments'), async ({ request }) => {
        requestedPath = new URL(request.url).pathname
        requestBody = await request.json()

        return new HttpResponse(null, { status: 204 })
      }),
      http.put(apiUrl('/api/admin/stock/3'), async ({ request }) => {
        requestedPath = new URL(request.url).pathname
        requestBody = await request.json()

        return new HttpResponse(null, { status: 204 })
      })
    )
  })

  it('shows the product, the variant and the current stock', () => {
    renderDialog()

    expect(screen.getByRole('heading', { name: 'Rain Jacket' })).toBeInTheDocument()
    expect(screen.getByText('M · BLACK')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
  })

  it('starts by adjusting the stock', () => {
    renderDialog()

    expect(screen.getByRole('button', { name: 'Adjust by' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Set to' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows the stock the variant will have after the change', async () => {
    renderDialog()

    await userEvent.type(amountInput(), '3')

    expect(screen.getByText('New stock: 8')).toBeInTheDocument()
  })

  it('shows a dash when the change would take the stock below zero', async () => {
    renderDialog()

    await userEvent.type(amountInput(), '-9')

    expect(screen.getByText('New stock: —')).toBeInTheDocument()
  })

  it('switches to setting the stock and clears the amount', async () => {
    renderDialog()
    await userEvent.type(amountInput(), '3')

    await userEvent.click(screen.getByRole('button', { name: 'Set to' }))

    expect(screen.getByRole('button', { name: 'Set to' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('New stock value')).toHaveValue(null)
  })

  it('asks for a number and sends nothing when the amount is empty', async () => {
    renderDialog()

    await save()

    expect(await screen.findByText(AMOUNT_MESSAGE)).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('does not accept an adjustment that takes the stock below zero', async () => {
    renderDialog()
    await userEvent.type(amountInput(), '-9')

    await save()

    expect(await screen.findByText('Stock cannot go below zero')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('does not accept a decimal amount', async () => {
    renderDialog()
    await userEvent.type(amountInput(), '2.5')

    await save()

    expect(await screen.findByText(AMOUNT_MESSAGE)).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('adjusts the stock by the amount, confirms and closes', async () => {
    const onClose = renderDialog()
    await userEvent.type(amountInput(), '4')

    await save()

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(requestedPath).toBe('/api/admin/stock/3/adjustments')
    expect(requestBody).toEqual({ delta: 4 })
    expect(toast.success).toHaveBeenCalledWith('Stock updated')
  })

  it('sets the stock to the new value', async () => {
    const onClose = renderDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Set to' }))
    await userEvent.type(screen.getByLabelText('New stock value'), '12')

    await save()

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(requestedPath).toBe('/api/admin/stock/3')
    expect(requestBody).toEqual({ stock: 12 })
  })

  it('shows the server message and stays open when it fails', async () => {
    server.use(
      http.post(apiUrl('/api/admin/stock/3/adjustments'), () =>
        HttpResponse.json({ message: 'Stock changed meanwhile' }, { status: 409 })
      )
    )
    const onClose = renderDialog()
    await userEvent.type(amountInput(), '4')

    await save()

    expect(await screen.findByText('Stock changed meanwhile')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
