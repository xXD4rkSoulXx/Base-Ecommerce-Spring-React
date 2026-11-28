import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminTeamMemberRow } from '@/components/row/admin/AdminTeamMemberRow'
import type { AdminTeamMemberResponse } from '@/types/admin/adminTeam'
import { formatDate } from '@/utils/format'

const member: AdminTeamMemberResponse = {
  id: 9,
  email: 'rui@velo.test',
  firstName: 'Rui',
  lastName: 'Lopes',
  role: 'MANAGER',
  createdAt: '2026-01-15T10:00:00Z'
}

const renderRow = (isSelf: boolean, canEdit: boolean) => {
  const onChangeRole = vi.fn()

  render(
    <table>
      <tbody>
        <AdminTeamMemberRow member={member} isSelf={isSelf} canEdit={canEdit} onChangeRole={onChangeRole} />
      </tbody>
    </table>
  )

  return onChangeRole
}

describe('AdminTeamMemberRow', () => {
  it('shows the name, the email, the role and the date', () => {
    renderRow(false, true)

    expect(screen.getByText('Rui Lopes')).toBeInTheDocument()
    expect(screen.getByText('rui@velo.test')).toBeInTheDocument()
    expect(screen.getByText('MANAGER')).toBeInTheDocument()
    expect(screen.getByText(formatDate(member.createdAt))).toBeInTheDocument()
  })

  it('lets the admin change the role of someone else', async () => {
    const onChangeRole = renderRow(false, true)

    await userEvent.click(screen.getByRole('button', { name: 'Role' }))

    expect(onChangeRole).toHaveBeenCalledExactlyOnceWith(member)
  })

  it('shows "You" and no button on the own row, even when the admin can edit', () => {
    renderRow(true, true)

    expect(screen.getByText('You')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows no button when the admin cannot edit', () => {
    renderRow(false, false)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByText('You')).not.toBeInTheDocument()
  })
})
