import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { NavBar } from '@/components/layout/NavBar'
import { useAuthStore } from '@/store/useAuthStore'
import { useCartStore } from '@/store/useCartStore'
import { useWishlistStore } from '@/store/useWishlistStore'
import { buildGuestCartItem, buildProduct, buildUser } from '@/test/builders'
import { renderWithProviders } from '@/test/render'
import { apiUrl, server } from '@/test/server'

const authInitialState = useAuthStore.getInitialState()
const cartInitialState = useCartStore.getInitialState()
const wishlistInitialState = useWishlistStore.getInitialState()

const mockEmptyServerData = () =>
  server.use(
    http.get(apiUrl('/api/cart'), () => HttpResponse.json({ items: [] })),
    http.get(apiUrl('/api/wishlist'), () => HttpResponse.json([]))
  )

const renderNavBar = () => {
  renderWithProviders(<NavBar />)

  return within(screen.getAllByRole('navigation')[0])
}

describe('NavBar', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState(authInitialState, true)
    useCartStore.setState(cartInitialState, true)
    useWishlistStore.setState(wishlistInitialState, true)
  })

  it('shows the store links, login and register to a visitor', () => {
    const nav = renderNavBar()

    expect(nav.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
    expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    expect(nav.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
    expect(nav.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register')
    expect(nav.queryByRole('link', { name: 'Account' })).not.toBeInTheDocument()
  })

  it('shows the account link instead of login and register when there is a user', () => {
    mockEmptyServerData()
    useAuthStore.getState().setAuth(buildUser(), 'token')

    const nav = renderNavBar()

    expect(nav.getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/account')
    expect(nav.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
    expect(nav.queryByRole('link', { name: 'Register' })).not.toBeInTheDocument()
  })

  it('hides the admin link from users without the dashboard permission', () => {
    mockEmptyServerData()
    useAuthStore.getState().setAuth(buildUser({ permissions: ['PRODUCTS_READ'] }), 'token')

    const nav = renderNavBar()

    expect(nav.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('shows the admin link to users with the dashboard permission', () => {
    mockEmptyServerData()
    useAuthStore.getState().setAuth(buildUser({ permissions: ['DASHBOARD_READ'] }), 'token')

    const nav = renderNavBar()

    expect(nav.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
  })

  it('shows the number of items in the cart with two digits', () => {
    useCartStore.getState().addToCart(buildGuestCartItem({ productSkuId: 1, quantity: 3 }))

    renderNavBar()

    expect(screen.getByRole('link', { name: /cart/i })).toHaveTextContent('Cart [03]')
  })

  it('shows an empty cart as zero', () => {
    renderNavBar()

    expect(screen.getByRole('link', { name: /cart/i })).toHaveTextContent('Cart [00]')
  })

  it('shows a badge on the wishlist only when it has items', () => {
    const { unmount } = renderWithProviders(<NavBar />)

    expect(within(screen.getByRole('link', { name: 'Wishlist' })).queryByText('1')).not.toBeInTheDocument()

    unmount()
    useWishlistStore.getState().addToWishlist(buildProduct({ id: 7 }))
    renderWithProviders(<NavBar />)

    expect(within(screen.getByRole('link', { name: 'Wishlist' })).getByText('1')).toBeInTheDocument()
  })

  it('keeps the menu closed until the menu button is pressed', async () => {
    renderNavBar()
    const drawer = screen.getByRole('dialog', { name: 'Site menu', hidden: true }).parentElement

    expect(drawer).toHaveAttribute('inert')

    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(drawer).not.toHaveAttribute('inert')
  })

  it('closes the menu with the close button', async () => {
    renderNavBar()
    const drawer = screen.getByRole('dialog', { name: 'Site menu', hidden: true }).parentElement
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))

    await userEvent.click(screen.getByRole('button', { name: 'Close menu' }))

    expect(drawer).toHaveAttribute('inert')
  })

  it('closes the menu after choosing a link inside it', async () => {
    renderNavBar()
    const dialog = screen.getByRole('dialog', { name: 'Site menu', hidden: true })
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))

    await userEvent.click(within(dialog).getByRole('link', { name: 'Shop' }))

    expect(dialog.parentElement).toHaveAttribute('inert')
  })

  it('offers login and register inside the menu to a visitor', () => {
    renderNavBar()
    const dialog = screen.getByRole('dialog', { name: 'Site menu', hidden: true })

    expect(within(dialog).getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
    expect(within(dialog).getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register')
  })
})
