import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RoleBadge } from '@/components/badge/RoleBadge'
import type { UserRole } from '@/types/user'

const ROLES: UserRole[] = ['ADMIN', 'MANAGER', 'MERCHANDISER', 'FULFILLMENT', 'SUPPORT', 'DEMO', 'CUSTOMER']

describe('RoleBadge', () => {
  it.each(ROLES)('shows the %s role', (role) => {
    render(<RoleBadge role={role} />)

    expect(screen.getByText(role)).toBeInTheDocument()
  })

  it('highlights the admin role in pink', () => {
    render(<RoleBadge role="ADMIN" />)

    expect(screen.getByText('ADMIN')).toHaveClass('text-neon-pink')
  })

  it('keeps the customer role discreet', () => {
    render(<RoleBadge role="CUSTOMER" />)

    expect(screen.getByText('CUSTOMER')).toHaveClass('text-muted-foreground')
  })
})
