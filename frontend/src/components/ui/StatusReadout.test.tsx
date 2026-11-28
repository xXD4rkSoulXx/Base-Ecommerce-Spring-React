import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusReadout } from '@/components/ui/StatusReadout'

describe('StatusReadout', () => {
  it('shows each line with its label and value', () => {
    render(
      <StatusReadout
        lines={[
          { label: 'Status', value: 'Offline', tone: 'pink' },
          { label: 'Region', value: 'EU', tone: 'cyan' }
        ]}
      />
    )

    expect(screen.getByText(/Status ::/)).toBeInTheDocument()
    expect(screen.getByText('Offline')).toBeInTheDocument()
    expect(screen.getByText(/Region ::/)).toBeInTheDocument()
    expect(screen.getByText('EU')).toBeInTheDocument()
  })

  it('colours the dot of each line by its tone', () => {
    render(
      <StatusReadout
        lines={[
          { label: 'Status', value: 'Offline', tone: 'pink' },
          { label: 'Region', value: 'EU', tone: 'cyan' }
        ]}
      />
    )

    const [pink, cyan] = screen.getAllByText('●')

    expect(pink).toHaveClass('text-neon-pink')
    expect(cyan).toHaveClass('text-neon-cyan')
  })

  it('shows nothing inside when there are no lines', () => {
    render(<StatusReadout lines={[]} />)

    expect(screen.queryByText('●')).not.toBeInTheDocument()
  })
})
