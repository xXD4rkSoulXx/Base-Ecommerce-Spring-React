import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminPageTitle } from '@/components/ui/admin/AdminPageTitle'

describe('AdminPageTitle', () => {
  it('shows the title as the main heading', () => {
    render(<AdminPageTitle>Products</AdminPageTitle>)

    expect(screen.getByRole('heading', { level: 1, name: 'Products' })).toBeInTheDocument()
  })

  it('adds the count in brackets', () => {
    render(<AdminPageTitle count={12}>Products</AdminPageTitle>)

    expect(screen.getByRole('heading', { level: 1, name: 'Products (12)' })).toBeInTheDocument()
  })

  it('shows a count of zero', () => {
    render(<AdminPageTitle count={0}>Products</AdminPageTitle>)

    expect(screen.getByRole('heading', { level: 1, name: 'Products (0)' })).toBeInTheDocument()
  })

  it('shows no count when there is none', () => {
    render(<AdminPageTitle>Products</AdminPageTitle>)

    expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('(')
  })

  it('shows the action when there is one', () => {
    render(<AdminPageTitle action={<button type="button">New product</button>}>Products</AdminPageTitle>)

    expect(screen.getByRole('button', { name: 'New product' })).toBeInTheDocument()
  })
})
