import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchField } from '@/components/ui/SearchField'

describe('SearchField', () => {
  it('shows the value and the placeholder', () => {
    render(<SearchField value="coat" placeholder="Search products" onChange={vi.fn()} onSubmit={vi.fn()} />)

    expect(screen.getByLabelText('Search')).toHaveValue('coat')
    expect(screen.getByPlaceholderText('Search products')).toBeInTheDocument()
  })

  it('reports what is typed', async () => {
    const onChange = vi.fn()
    render(<SearchField value="" placeholder="Search" onChange={onChange} onSubmit={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Search'), 'a')

    expect(onChange).toHaveBeenCalledExactlyOnceWith('a')
  })

  it('submits with the Enter key', async () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault())
    render(<SearchField value="coat" placeholder="Search" onChange={vi.fn()} onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText('Search'), '{Enter}')

    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('submits when the form is submitted', () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault())
    const { container } = render(
      <SearchField value="coat" placeholder="Search" onChange={vi.fn()} onSubmit={onSubmit} />
    )

    fireEvent.submit(container.querySelector('form')!)

    expect(onSubmit).toHaveBeenCalledOnce()
  })
})
