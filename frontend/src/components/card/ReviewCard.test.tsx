import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ReviewCard } from '@/components/card/ReviewCard'
import { formatDate } from '@/utils/format'
import type { ReviewResponse } from '@/types/review'

const review: ReviewResponse = {
  id: 1,
  title: 'Great jacket',
  description: 'Keeps the rain out.',
  rating: 4,
  userFullName: 'Ana Costa',
  createdAt: '2026-03-10T12:00:00Z'
}

describe('ReviewCard', () => {
  it('shows the title, the description and the author', () => {
    render(<ReviewCard review={review} />)

    expect(screen.getByRole('heading', { name: 'Great jacket' })).toBeInTheDocument()
    expect(screen.getByText('Keeps the rain out.')).toBeInTheDocument()
    expect(screen.getByText('— Ana Costa')).toBeInTheDocument()
  })

  it('shows the rating as stars', () => {
    render(<ReviewCard review={review} />)

    expect(screen.getByRole('img', { name: 'Rated 4 out of 5' })).toBeInTheDocument()
  })

  it('shows when the review was written', () => {
    render(<ReviewCard review={review} />)

    expect(screen.getByText(formatDate(review.createdAt))).toBeInTheDocument()
  })
})
