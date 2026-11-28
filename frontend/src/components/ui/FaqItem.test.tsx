import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FaqItem } from '@/components/ui/FaqItem'

const renderItem = () => render(<FaqItem question="How long is shipping?" answer="Two to five days." />)

const question = () => screen.getByRole('button', { name: 'How long is shipping?' })

describe('FaqItem', () => {
  it('starts closed with only the question visible', () => {
    renderItem()

    expect(question()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Two to five days.')).not.toBeInTheDocument()
  })

  it('opens to show the answer', async () => {
    renderItem()

    await userEvent.click(question())

    expect(question()).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Two to five days.')).toBeInTheDocument()
  })

  it('closes again', async () => {
    renderItem()

    await userEvent.click(question())
    await userEvent.click(question())

    expect(question()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Two to five days.')).not.toBeInTheDocument()
  })
})
