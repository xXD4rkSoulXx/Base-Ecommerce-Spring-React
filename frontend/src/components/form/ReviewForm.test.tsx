import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReviewForm } from '@/components/form/ReviewForm'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

let requestBody: unknown

const renderForm = () => {
  const onClose = vi.fn()

  renderWithProviders(<ReviewForm productId="9" onClose={onClose} />)

  return onClose
}

const title = () => screen.getByLabelText('Title')
const description = () => screen.getByLabelText('Description')
const transmit = () => userEvent.click(screen.getByRole('button', { name: 'Transmit' }))

const fill = async () => {
  await userEvent.type(title(), 'Great jacket')
  await userEvent.type(description(), 'Warm and light')
}

describe('ReviewForm', () => {
  beforeEach(() => {
    requestBody = undefined
    vi.clearAllMocks()
    server.use(
      http.post(apiUrl('/api/products/9/review'), async ({ request }) => {
        requestBody = await request.json()

        return HttpResponse.json({})
      })
    )
  })

  it('starts with five stars selected', () => {
    renderForm()

    expect(screen.getByText('5/5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '5 stars' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('changes the rating when a star is chosen', async () => {
    renderForm()

    await userEvent.click(screen.getByRole('button', { name: '3 stars' }))

    expect(screen.getByText('3/5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '3 stars' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '5 stars' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('asks for the title and the description and sends nothing when both are empty', async () => {
    renderForm()

    await transmit()

    expect(await screen.findByText('Title is required')).toBeInTheDocument()
    expect(screen.getByText('Description is required')).toBeInTheDocument()
    expect(title()).toHaveAttribute('aria-invalid', 'true')
    expect(requestBody).toBeUndefined()
  })

  it('treats spaces only as empty', async () => {
    renderForm()
    await userEvent.type(title(), '   ')
    await userEvent.type(description(), '   ')

    await transmit()

    expect(await screen.findByText('Title is required')).toBeInTheDocument()
    expect(screen.getByText('Description is required')).toBeInTheDocument()
  })

  it('rejects a title longer than 100 characters', async () => {
    renderForm()
    await userEvent.click(title())
    await userEvent.paste('a'.repeat(101))
    await userEvent.type(description(), 'Warm and light')

    await transmit()

    expect(await screen.findByText('Title must be at most 100 characters')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('rejects a description longer than 2000 characters', async () => {
    renderForm()
    await userEvent.type(title(), 'Great jacket')
    await userEvent.click(description())
    await userEvent.paste('a'.repeat(2001))

    await transmit()

    expect(await screen.findByText('Description must be at most 2000 characters')).toBeInTheDocument()
    expect(requestBody).toBeUndefined()
  })

  it('sends the review, confirms and closes', async () => {
    const onClose = renderForm()
    await userEvent.click(screen.getByRole('button', { name: '4 stars' }))
    await userEvent.type(title(), '  Great jacket  ')
    await userEvent.type(description(), 'Warm and light')

    await transmit()

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(requestBody).toEqual({ rating: 4, title: 'Great jacket', description: 'Warm and light' })
    expect(toast.success).toHaveBeenCalledWith('Review submitted')
  })

  it('shows the server message and stays open when it fails', async () => {
    server.use(
      http.post(apiUrl('/api/products/9/review'), () =>
        HttpResponse.json({ message: 'You already reviewed this product' }, { status: 409 })
      )
    )
    const onClose = renderForm()
    await fill()

    await transmit()

    expect(await screen.findByRole('alert')).toHaveTextContent('You already reviewed this product')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('blocks the button and says it is sending while it waits', async () => {
    server.use(
      http.post(apiUrl('/api/products/9/review'), async () => {
        await delay(100)

        return HttpResponse.json({})
      })
    )
    renderForm()
    await fill()

    await transmit()

    expect(await screen.findByRole('button', { name: 'Transmitting...' })).toBeDisabled()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderForm()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
