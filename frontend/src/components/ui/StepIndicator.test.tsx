import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepIndicator } from '@/components/ui/StepIndicator'

const steps = ['Address', 'Shipping', 'Review']

const item = (label: string) => screen.getByText(label).closest('li') as HTMLElement

describe('StepIndicator', () => {
  it('lists the steps in order with their numbers', () => {
    render(<StepIndicator steps={steps} current={1} />)

    const items = screen.getAllByRole('listitem')

    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('1Address')
    expect(items[1]).toHaveTextContent('2Shipping')
    expect(items[2]).toHaveTextContent('3Review')
  })

  it('marks only the current step', () => {
    render(<StepIndicator steps={steps} current={2} />)

    expect(item('Address')).not.toHaveAttribute('aria-current')
    expect(item('Shipping')).toHaveAttribute('aria-current', 'step')
    expect(item('Review')).not.toHaveAttribute('aria-current')
  })

  it('shows a check instead of the number on the steps already done', () => {
    render(<StepIndicator steps={steps} current={3} />)

    expect(within(item('Address')).queryByText('1')).not.toBeInTheDocument()
    expect(within(item('Shipping')).queryByText('2')).not.toBeInTheDocument()
    expect(within(item('Review')).getByText('3')).toBeInTheDocument()
  })

  it('keeps the number on the steps still to do', () => {
    render(<StepIndicator steps={steps} current={1} />)

    expect(within(item('Shipping')).getByText('2')).toBeInTheDocument()
    expect(within(item('Review')).getByText('3')).toBeInTheDocument()
  })

  it('draws a separator after every step but the last', () => {
    const { container } = render(<StepIndicator steps={steps} current={1} />)

    expect(container.querySelectorAll('li > span.h-px')).toHaveLength(2)
  })
})
