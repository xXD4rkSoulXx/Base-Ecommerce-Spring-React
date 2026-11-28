import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminMenuMobile } from '@/components/layout/admin/AdminMenuMobile'
import { useAuthStore } from '@/store/useAuthStore'
import { buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'

const initialState = useAuthStore.getInitialState()

const renderMenu = (open = true) => {
  const onClose = vi.fn()
  useAuthStore.getState().setAuth(buildUser({ role: 'ADMIN', permissions: ['DASHBOARD_READ', 'ORDERS_READ'] }), 'token')
  renderWithProviders(<AdminMenuMobile open={open} onClose={onClose} />, ['/admin'])

  return { onClose, dialog: screen.getByRole('dialog', { name: 'Admin menu', hidden: true }) }
}

describe('AdminMenuMobile', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState(initialState, true)
  })

  it('shows the brand, the sections the user can open and the way back to the store', () => {
    const { dialog } = renderMenu()

    expect(within(dialog).getByText('Admin Console')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Orders' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /back to store/i })).toBeInTheDocument()
  })

  it('closes after choosing a section', async () => {
    const { dialog, onClose } = renderMenu()

    await userEvent.click(within(dialog).getByRole('link', { name: 'Orders' }))

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes when the user leaves the admin area', async () => {
    const { dialog, onClose } = renderMenu()

    await userEvent.click(within(dialog).getByRole('button', { name: /back to store/i }))

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('is inert while closed', () => {
    const { dialog } = renderMenu(false)

    expect(dialog.parentElement).toHaveAttribute('inert')
  })
})
