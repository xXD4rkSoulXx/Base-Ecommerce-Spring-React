import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ServerWakingBanner } from '@/components/layout/ServerWakingBanner'
import { useServerStatusStore } from '@/store/useServerStatusStore'

const initialState = useServerStatusStore.getInitialState()

describe('ServerWakingBanner', () => {
  beforeEach(() => {
    useServerStatusStore.setState(initialState, true)
  })

  it('shows nothing while the server is awake', () => {
    render(<ServerWakingBanner />)

    expect(screen.queryByText(/waking up the server/i)).not.toBeInTheDocument()
  })

  it('shows the message while the server is waking up', () => {
    useServerStatusStore.setState({ isWaking: true })

    render(<ServerWakingBanner />)

    expect(screen.getByText(/waking up the server/i)).toBeInTheDocument()
  })

  it('hides the message once the server answers', () => {
    useServerStatusStore.setState({ isWaking: true })
    render(<ServerWakingBanner />)

    act(() => useServerStatusStore.getState().setWaking(false))

    expect(screen.queryByText(/waking up the server/i)).not.toBeInTheDocument()
  })

  it('keeps a polite status region in the page so screen readers announce the message', () => {
    render(<ServerWakingBanner />)

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })
})
