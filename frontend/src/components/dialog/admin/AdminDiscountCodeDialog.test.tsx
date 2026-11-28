import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminDiscountCodeDialog } from '@/components/dialog/admin/AdminDiscountCodeDialog'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { AdminDiscountCodeResponse } from '@/types/admin/adminDiscountCode'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const existing: AdminDiscountCodeResponse = {
  id: 4,
  code: 'WELCOME10',
  discountPercentage: 10,
  active: true,
  orders: 3,
  createdAt: '2026-03-10T12:00:00Z'
}

const PERCENTAGE_MESSAGE = 'Discount must be a whole number between 1 and 100'

let requestBody: unknown

const renderDialog = (discountCode: AdminDiscountCodeResponse | null) => {
  const onClose = vi.fn()

  renderWithProviders(<AdminDiscountCodeDialog discountCode={discountCode} onClose={onClose} />)

  return onClose
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

describe('AdminDiscountCodeDialog', () => {
  beforeEach(() => {
    requestBody = undefined
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    server.use(
      http.post(apiUrl('/api/admin/discount-codes'), async ({ request }) => {
        requestBody = await request.json()

        return HttpResponse.json(existing)
      }),
      http.put(apiUrl('/api/admin/discount-codes/4'), async ({ request }) => {
        requestBody = await request.json()

        return HttpResponse.json(existing)
      })
    )
  })

  describe('creating a code', () => {
    it('asks for the code and the discount', () => {
      renderDialog(null)

      expect(screen.getByRole('heading', { name: 'New code' })).toBeInTheDocument()
      expect(screen.getByLabelText('Code')).toBeInTheDocument()
      expect(screen.getByLabelText('Discount (%)')).toBeInTheDocument()
    })

    it('asks for both and sends nothing when the form is empty', async () => {
      renderDialog(null)

      await save()

      expect(await screen.findByText(/Code must have 3 to 20 characters/)).toBeInTheDocument()
      expect(screen.getByText(PERCENTAGE_MESSAGE)).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it('rejects a code with invalid characters', async () => {
      renderDialog(null)
      await userEvent.type(screen.getByLabelText('Code'), 'sale 20!')
      await userEvent.type(screen.getByLabelText('Discount (%)'), '20')

      await save()

      expect(await screen.findByText(/Code must have 3 to 20 characters/)).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it.each(['0', '101', '2.5'])('rejects a discount of %s', async (value) => {
      renderDialog(null)
      await userEvent.type(screen.getByLabelText('Code'), 'SALE20')
      await userEvent.type(screen.getByLabelText('Discount (%)'), value)

      await save()

      expect(await screen.findByText(PERCENTAGE_MESSAGE)).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it('sends the code in upper case, confirms and closes', async () => {
      const onClose = renderDialog(null)
      await userEvent.type(screen.getByLabelText('Code'), ' summer-20 ')
      await userEvent.type(screen.getByLabelText('Discount (%)'), '15')

      await save()

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(requestBody).toEqual({ code: 'SUMMER-20', discountPercentage: 15 })
      expect(toast.success).toHaveBeenCalledWith('Code created')
    })
  })

  describe('editing a code', () => {
    it('shows the code as read only and the current discount', () => {
      renderDialog(existing)

      expect(screen.getByRole('heading', { name: 'Edit code' })).toBeInTheDocument()
      expect(screen.getByText('WELCOME10')).toBeInTheDocument()
      expect(screen.queryByLabelText('Code')).not.toBeInTheDocument()
      expect(screen.getByLabelText('Discount (%)')).toHaveValue(10)
    })

    it('sends only the new discount, confirms and closes', async () => {
      const onClose = renderDialog(existing)
      await userEvent.clear(screen.getByLabelText('Discount (%)'))
      await userEvent.type(screen.getByLabelText('Discount (%)'), '25')

      await save()

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(requestBody).toEqual({ discountPercentage: 25 })
      expect(toast.success).toHaveBeenCalledWith('Code updated')
    })
  })

  it('shows the server message and stays open when it fails', async () => {
    server.use(
      http.post(apiUrl('/api/admin/discount-codes'), () =>
        HttpResponse.json({ message: 'That code already exists' }, { status: 409 })
      )
    )
    const onClose = renderDialog(null)
    await userEvent.type(screen.getByLabelText('Code'), 'SALE20')
    await userEvent.type(screen.getByLabelText('Discount (%)'), '20')

    await save()

    expect(await screen.findByText('That code already exists')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderDialog(null)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
