import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminRejectReturnDialog } from '@/components/dialog/admin/AdminRejectReturnDialog'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { AdminReturnResponse } from '@/types/admin/adminReturn'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const orderReturn = { id: 7, customerEmail: 'ana@mail.com' } as AdminReturnResponse

let requestBody: unknown

const renderDialog = () => {
  const onClose = vi.fn()

  renderWithProviders(<AdminRejectReturnDialog orderReturn={orderReturn} onClose={onClose} />)

  return onClose
}

const reject = () => userEvent.click(screen.getByRole('button', { name: 'Reject return' }))

describe('AdminRejectReturnDialog', () => {
  beforeEach(() => {
    requestBody = undefined
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    server.use(
      http.post(apiUrl('/api/admin/returns/7/reject'), async ({ request }) => {
        requestBody = await request.json()

        return HttpResponse.json({})
      })
    )
  })

  it('shows which return is being rejected and who will see the reason', () => {
    renderDialog()

    expect(screen.getByRole('heading', { name: 'Return #7' })).toBeInTheDocument()
    expect(screen.getByText(/ana@mail.com/)).toBeInTheDocument()
  })

  it('asks for a reason and sends nothing when it is empty', async () => {
    renderDialog()

    await reject()

    expect(await screen.findByText('Reason is required')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('treats a reason made only of spaces as empty', async () => {
    renderDialog()
    await userEvent.type(screen.getByLabelText('Reason'), '   ')

    await reject()

    expect(await screen.findByText('Reason is required')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('rejects a reason longer than 255 characters', async () => {
    renderDialog()
    await userEvent.click(screen.getByLabelText('Reason'))
    await userEvent.paste('a'.repeat(256))

    await reject()

    expect(await screen.findByText('Reason must be at most 255 characters')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('sends the reason trimmed, confirms and closes', async () => {
    const onClose = renderDialog()
    await userEvent.type(screen.getByLabelText('Reason'), '  Item was worn  ')

    await reject()

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(requestBody).toEqual({ reason: 'Item was worn' })
    expect(toast.success).toHaveBeenCalledWith('Return #7 rejected')
  })

  it('shows the server message and stays open when it fails', async () => {
    server.use(
      http.post(apiUrl('/api/admin/returns/7/reject'), () =>
        HttpResponse.json({ message: 'Return is not pending' }, { status: 409 })
      )
    )
    const onClose = renderDialog()
    await userEvent.type(screen.getByLabelText('Reason'), 'Worn')

    await reject()

    expect(await screen.findByText('Return is not pending')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
