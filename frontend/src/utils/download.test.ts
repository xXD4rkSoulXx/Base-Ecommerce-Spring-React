import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFile } from '@/utils/download'

describe('downloadFile', () => {
  let createObjectURL: ReturnType<typeof vi.fn>
  let revokeObjectURL: ReturnType<typeof vi.fn>
  let click: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    createObjectURL = vi.fn(() => 'blob:fake-url')
    revokeObjectURL = vi.fn()
    URL.createObjectURL = createObjectURL as typeof URL.createObjectURL
    URL.revokeObjectURL = revokeObjectURL as typeof URL.revokeObjectURL
    click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('downloadFile: creates a URL for the file', () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' })

    downloadFile(blob, 'slip.pdf')

    expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(blob)
  })

  it('downloadFile: clicks a link that points to the URL with the given name', () => {
    downloadFile(new Blob(['pdf']), 'order-42-shipping-slip.pdf')

    expect(click).toHaveBeenCalledOnce()

    const link = click.mock.contexts[0] as HTMLAnchorElement

    expect(link.href).toBe('blob:fake-url')
    expect(link.download).toBe('order-42-shipping-slip.pdf')
  })

  it('downloadFile: releases the URL after the click', () => {
    const order: string[] = []
    click.mockImplementation(() => {
      order.push('click')
    })
    revokeObjectURL.mockImplementation(() => {
      order.push('revoke')
    })

    downloadFile(new Blob(['pdf']), 'slip.pdf')

    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:fake-url')
    expect(order).toEqual(['click', 'revoke'])
  })

  it('downloadFile: does not leave the link in the page', () => {
    downloadFile(new Blob(['pdf']), 'slip.pdf')

    expect(document.querySelector('a[download]')).toBeNull()
  })
})
