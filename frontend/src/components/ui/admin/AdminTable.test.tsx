import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminTable } from '@/components/ui/admin/AdminTable'

const columns = [{ label: 'Name' }, { label: 'Stock', alignRight: true }]

const renderTable = (empty: boolean) =>
  render(
    <AdminTable columns={columns} minWidthClassName="min-w-[600px]" empty={empty} emptyMessage="Nothing here">
      <tr>
        <td>Rain Jacket</td>
        <td>4</td>
      </tr>
    </AdminTable>
  )

describe('AdminTable', () => {
  it('shows a header for each column', () => {
    renderTable(false)

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Name', 'Stock'])
  })

  it('aligns to the right only the columns that ask for it', () => {
    renderTable(false)

    expect(screen.getByRole('columnheader', { name: 'Name' })).not.toHaveClass('text-right')
    expect(screen.getByRole('columnheader', { name: 'Stock' })).toHaveClass('text-right')
  })

  it('applies the minimum width class', () => {
    renderTable(false)

    expect(screen.getByRole('table')).toHaveClass('min-w-[600px]')
  })

  it('shows the rows when it is not empty', () => {
    renderTable(false)

    expect(screen.getByText('Rain Jacket')).toBeInTheDocument()
    expect(screen.queryByText('Nothing here')).not.toBeInTheDocument()
  })

  it('shows the empty message across every column instead of the rows', () => {
    renderTable(true)

    const cell = screen.getByText('Nothing here')

    expect(cell).toHaveAttribute('colspan', '2')
    expect(screen.queryByText('Rain Jacket')).not.toBeInTheDocument()
    expect(within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row')).toHaveLength(1)
  })
})
