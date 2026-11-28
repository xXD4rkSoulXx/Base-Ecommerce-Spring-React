import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrderAddressSection } from '@/components/section/OrderAddressSection'
import type { ShippingAddress } from '@/types/order'

const address = {
  recipientName: 'Ana Costa',
  addressLine1: 'Rua das Flores 1',
  city: 'Lisboa',
  postalCode: '1000-001',
  country: 'PT'
} as ShippingAddress

describe('OrderAddressSection', () => {
  it('shows the recipient, the street, the city and the country by name', () => {
    render(<OrderAddressSection address={address} />)

    expect(screen.getByText('Ana Costa')).toBeInTheDocument()
    expect(screen.getByText('Rua das Flores 1')).toBeInTheDocument()
    expect(screen.getByText('1000-001 Lisboa')).toBeInTheDocument()
    expect(screen.getByText('Portugal')).toBeInTheDocument()
  })

  it('adds the second address line', () => {
    render(<OrderAddressSection address={{ ...address, addressLine2: 'Andar 2' }} />)

    expect(screen.getByText('Rua das Flores 1, Andar 2')).toBeInTheDocument()
  })

  it('adds the state', () => {
    render(<OrderAddressSection address={{ ...address, state: 'Lisboa District' }} />)

    expect(screen.getByText('1000-001 Lisboa, Lisboa District')).toBeInTheDocument()
  })
})
