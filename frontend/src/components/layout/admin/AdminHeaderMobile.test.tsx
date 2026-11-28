import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminHeaderMobile } from '@/components/layout/admin/AdminHeaderMobile'
import { APP_NAME } from '@/constants'
import { renderWithProviders } from '@/test/render'

describe('AdminHeaderMobile', () => {
  it('opens the admin menu when the menu button is pressed', async () => {
    const onOpenMenu = vi.fn()
    renderWithProviders(<AdminHeaderMobile onOpenMenu={onOpenMenu} />)

    await userEvent.click(screen.getByRole('button', { name: 'Open admin menu' }))

    expect(onOpenMenu).toHaveBeenCalledOnce()
  })

  it('links the app name to the admin home page', () => {
    renderWithProviders(<AdminHeaderMobile onOpenMenu={vi.fn()} />)

    expect(screen.getByRole('link', { name: APP_NAME })).toHaveAttribute('href', '/admin')
  })
})
