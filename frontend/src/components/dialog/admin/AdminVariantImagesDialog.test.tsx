import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminVariantImagesDialog } from '@/components/dialog/admin/AdminVariantImagesDialog'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { AdminProductSkuResponse } from '@/types/admin/adminProductSku'
import type { AdminProductSkuImageResponse } from '@/types/admin/adminProductSkuImage'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const variant = { id: 5, size: 'M', color: 'BLACK' } as AdminProductSkuResponse

const images: AdminProductSkuImageResponse[] = [
  { id: 11, path: '/img/a.webp', skuCover: false, productCover: false },
  { id: 12, path: '/img/b.webp', skuCover: true, productCover: true }
]

const IMAGES_PATH = '/api/admin/products/9/skus/5/images'

let uploaded: boolean
let calledPaths: string[]

const mockImages = (list: AdminProductSkuImageResponse[] = images) =>
  server.use(http.get(apiUrl(IMAGES_PATH), () => HttpResponse.json(list)))

const renderDialog = () => {
  const onClose = vi.fn()
  const { container } = renderWithProviders(
    <AdminVariantImagesDialog productId={9} variant={variant} onClose={onClose} />
  )

  return { onClose, fileInput: container.querySelector('input[type="file"]') as HTMLInputElement }
}

const png = (name = 'photo.png') => new File(['x'], name, { type: 'image/png' })

describe('AdminVariantImagesDialog', () => {
  beforeEach(() => {
    uploaded = false
    calledPaths = []
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    mockImages()
    server.use(
      http.post(apiUrl(IMAGES_PATH), async ({ request }) => {
        const data = await request.formData()

        uploaded = data.has('file')

        return HttpResponse.json(images[0])
      }),
      http.put(apiUrl(`${IMAGES_PATH}/:imageId/sku-cover`), ({ request }) => {
        calledPaths.push(new URL(request.url).pathname)

        return new HttpResponse(null, { status: 204 })
      }),
      http.put(apiUrl(`${IMAGES_PATH}/:imageId/product-cover`), ({ request }) => {
        calledPaths.push(new URL(request.url).pathname)

        return new HttpResponse(null, { status: 204 })
      }),
      http.delete(apiUrl(`${IMAGES_PATH}/:imageId`), ({ request }) => {
        calledPaths.push(new URL(request.url).pathname)

        return new HttpResponse(null, { status: 204 })
      })
    )
  })

  it('shows the variant in the title and says which images are accepted', () => {
    renderDialog()

    expect(screen.getByRole('heading', { name: 'M · BLACK' })).toBeInTheDocument()
    expect(screen.getByText(/JPEG, PNG or WebP, up to 5 MB/)).toBeInTheDocument()
  })

  it('shows a loading message and then the images', async () => {
    renderDialog()

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByRole('img', { name: 'Image 1' })).toHaveAttribute('src', '/img/a.webp')
    expect(screen.getByRole('img', { name: 'Image 2' })).toBeInTheDocument()
  })

  it('says there are no images yet', async () => {
    mockImages([])
    renderDialog()

    expect(await screen.findByText('No images yet')).toBeInTheDocument()
  })

  it('says the images could not be loaded', async () => {
    server.use(http.get(apiUrl(IMAGES_PATH), () => new HttpResponse(null, { status: 500 })))
    renderDialog()

    expect(await screen.findByText('Could not load the images')).toBeInTheDocument()
  })

  it('uploads a chosen image and confirms', async () => {
    const { fileInput } = renderDialog()

    await userEvent.upload(fileInput, png('front.png'))

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Image uploaded'))
    expect(uploaded).toBe(true)
  })

  it('uploads an image dropped on the area', async () => {
    renderDialog()
    const dropzone = screen.getByRole('button', { name: /drag an image here/i })

    fireEvent.drop(dropzone, { dataTransfer: { files: [png('dropped.png')] } })

    await waitFor(() => expect(uploaded).toBe(true))
  })

  it('rejects a file that is not a JPEG, PNG or WebP image', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const { fileInput } = renderDialog()

    await user.upload(fileInput, new File(['x'], 'anim.gif', { type: 'image/gif' }))

    expect(await screen.findByText('Only JPEG, PNG or WebP images are accepted')).toBeInTheDocument()
    expect(uploaded).toBe(false)
  })

  it('rejects an image larger than 5 MB', async () => {
    const { fileInput } = renderDialog()
    const big = new File([new ArrayBuffer(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })

    await userEvent.upload(fileInput, big)

    expect(await screen.findByText('The image must be at most 5 MB')).toBeInTheDocument()
    expect(uploaded).toBe(false)
  })

  it('shows the server message when the upload fails', async () => {
    server.use(
      http.post(apiUrl(IMAGES_PATH), () =>
        HttpResponse.json({ message: 'Image could not be processed' }, { status: 422 })
      )
    )
    const { fileInput } = renderDialog()

    await userEvent.upload(fileInput, png())

    expect(await screen.findByText('Image could not be processed')).toBeInTheDocument()
  })

  it('shows that it is uploading and blocks the area meanwhile', async () => {
    server.use(
      http.post(apiUrl(IMAGES_PATH), async () => {
        await delay(100)

        return HttpResponse.json(images[0])
      })
    )
    const { fileInput } = renderDialog()

    await userEvent.upload(fileInput, png())

    expect(await screen.findByRole('button', { name: 'Uploading...' })).toBeDisabled()
  })

  it('makes an image the variant cover', async () => {
    renderDialog()
    await screen.findByRole('img', { name: 'Image 1' })

    await userEvent.click(screen.getByRole('button', { name: 'Set as variant cover' }))

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Variant cover updated'))
    expect(calledPaths).toEqual([`${IMAGES_PATH}/11/sku-cover`])
  })

  it('makes an image the product cover', async () => {
    renderDialog()
    await screen.findByRole('img', { name: 'Image 1' })

    await userEvent.click(screen.getByRole('button', { name: 'Set as product cover' }))

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Product cover updated'))
    expect(calledPaths).toEqual([`${IMAGES_PATH}/11/product-cover`])
  })

  it('removes an image', async () => {
    renderDialog()
    await screen.findByRole('img', { name: 'Image 1' })

    await userEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0])

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Image removed'))
    expect(calledPaths).toEqual([`${IMAGES_PATH}/11`])
  })

  it('shows the server message when an image cannot be removed', async () => {
    server.use(
      http.delete(apiUrl(`${IMAGES_PATH}/:imageId`), () =>
        HttpResponse.json({ message: 'The only image cannot be removed' }, { status: 409 })
      )
    )
    renderDialog()
    await screen.findByRole('img', { name: 'Image 1' })

    await userEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0])

    expect(await screen.findByText('The only image cannot be removed')).toBeInTheDocument()
  })

  it('closes with the X in the header', async () => {
    const { onClose } = renderDialog()

    await userEvent.click(screen.getByLabelText('Close'))

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes with the close button at the bottom', async () => {
    const { onClose } = renderDialog()

    await userEvent.click(screen.getByText('Close', { selector: 'button' }))

    expect(onClose).toHaveBeenCalledOnce()
  })
})
