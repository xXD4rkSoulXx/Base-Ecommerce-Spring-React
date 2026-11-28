import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminVariantDialog } from '@/components/dialog/admin/AdminVariantDialog'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import type { AdminProductSkuResponse } from '@/types/admin/adminProductSku'
import type { ProductCategory } from '@/types/product'

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const variant: AdminProductSkuResponse = {
  id: 5,
  size: 'M',
  color: 'BLACK',
  stock: 4,
  weightGrams: 900,
  lengthCm: 38,
  widthCm: 30,
  heightCm: 8,
  discountPercentage: 10,
  active: true
}

let requestBody: unknown

const renderDialog = (target: AdminProductSkuResponse | null, category: ProductCategory = 'OUTERWEAR') => {
  const onClose = vi.fn()

  renderWithProviders(
    <AdminVariantDialog productId={9} productCategory={category} variant={target} onClose={onClose} />
  )

  return onClose
}

const sizeSelect = () => screen.getByLabelText('Size')
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

const fillDetails = async () => {
  await userEvent.type(screen.getByLabelText('Weight (g)'), '900')
  await userEvent.type(screen.getByLabelText('Length (cm)'), '38')
  await userEvent.type(screen.getByLabelText('Width (cm)'), '30')
  await userEvent.type(screen.getByLabelText('Height (cm)'), '8')
}

describe('AdminVariantDialog', () => {
  beforeEach(() => {
    requestBody = undefined
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true
    }
    server.use(
      http.post(apiUrl('/api/admin/products/9/skus'), async ({ request }) => {
        requestBody = await request.json()

        return HttpResponse.json(variant)
      }),
      http.put(apiUrl('/api/admin/products/9/skus/5'), async ({ request }) => {
        requestBody = await request.json()

        return HttpResponse.json(variant)
      })
    )
  })

  describe('adding a variant', () => {
    it('offers letter sizes for clothing', () => {
      renderDialog(null, 'OUTERWEAR')

      const options = within(sizeSelect())
        .getAllByRole('option')
        .map((option) => option.textContent)

      expect(screen.getByRole('heading', { name: 'Add variant' })).toBeInTheDocument()
      expect(options).toEqual(['Select a size', 'XS', 'S', 'M', 'L', 'XL', 'XXL'])
    })

    it('offers shoe sizes from 15 to 46 for footwear', () => {
      renderDialog(null, 'FOOTWEAR')

      const options = within(sizeSelect()).getAllByRole('option')

      expect(options).toHaveLength(33)
      expect(options[1]).toHaveTextContent('15')
      expect(options[32]).toHaveTextContent('46')
    })

    it('preselects the only size available for accessories', () => {
      renderDialog(null, 'ACCESSORIES')

      expect(sizeSelect()).toHaveValue('ONE_SIZE')
    })

    it('offers the 18 colours', () => {
      renderDialog(null)

      expect(within(screen.getByLabelText('Color')).getAllByRole('option')).toHaveLength(19)
    })

    it('starts without a discount override', () => {
      renderDialog(null)

      expect(screen.getByLabelText('Discount override (%)')).toHaveValue(0)
    })

    it('asks for every required field and sends nothing when the form is empty', async () => {
      renderDialog(null)

      await save()

      expect(await screen.findByText('Select a size', { selector: 'p' })).toBeInTheDocument()
      expect(screen.getByText('Select a color', { selector: 'p' })).toBeInTheDocument()
      expect(screen.getByText('Weight must be a whole number between 1 and 100000 g')).toBeInTheDocument()
      expect(screen.getByText('Length must be a whole number between 1 and 1000 cm')).toBeInTheDocument()
      expect(screen.getByText('Width must be a whole number between 1 and 1000 cm')).toBeInTheDocument()
      expect(screen.getByText('Height must be a whole number between 1 and 1000 cm')).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it('rejects a discount above 100', async () => {
      renderDialog(null, 'ACCESSORIES')
      await userEvent.selectOptions(screen.getByLabelText('Color'), 'BLACK')
      await fillDetails()
      await userEvent.clear(screen.getByLabelText('Discount override (%)'))
      await userEvent.type(screen.getByLabelText('Discount override (%)'), '101')

      await save()

      expect(await screen.findByText('Discount must be a whole number between 0 and 100')).toBeInTheDocument()
      expect(requestBody).toBeUndefined()
    })

    it('creates the variant with every field, confirms and closes', async () => {
      const onClose = renderDialog(null)
      await userEvent.selectOptions(sizeSelect(), 'M')
      await userEvent.selectOptions(screen.getByLabelText('Color'), 'BLACK')
      await fillDetails()

      await save()

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(requestBody).toEqual({
        size: 'M',
        color: 'BLACK',
        weightGrams: 900,
        lengthCm: 38,
        widthCm: 30,
        heightCm: 8,
        discountPercentage: 0
      })
      expect(toast.success).toHaveBeenCalledWith('Variant added')
    })
  })

  describe('editing a variant', () => {
    it('shows the size and the colour as read only and the current values', () => {
      renderDialog(variant)

      expect(screen.getByRole('heading', { name: 'Edit variant' })).toBeInTheDocument()
      expect(screen.getByText('BLACK')).toBeInTheDocument()
      expect(screen.queryByLabelText('Size')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Color')).not.toBeInTheDocument()
      expect(screen.getByLabelText('Weight (g)')).toHaveValue(900)
      expect(screen.getByLabelText('Discount override (%)')).toHaveValue(10)
    })

    it('sends only the details, without the size and the colour, then confirms and closes', async () => {
      const onClose = renderDialog(variant)
      await userEvent.clear(screen.getByLabelText('Weight (g)'))
      await userEvent.type(screen.getByLabelText('Weight (g)'), '800')

      await save()

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(requestBody).toEqual({
        weightGrams: 800,
        lengthCm: 38,
        widthCm: 30,
        heightCm: 8,
        discountPercentage: 10
      })
      expect(toast.success).toHaveBeenCalledWith('Variant updated')
    })
  })

  it('shows the server message and stays open when it fails', async () => {
    server.use(
      http.put(apiUrl('/api/admin/products/9/skus/5'), () =>
        HttpResponse.json({ message: 'Dimensions do not fit any box' }, { status: 400 })
      )
    )
    const onClose = renderDialog(variant)

    await save()

    expect(await screen.findByText('Dimensions do not fit any box')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes with the cancel button without sending anything', async () => {
    const onClose = renderDialog(null)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(requestBody).toBeUndefined()
  })
})
