import { beforeEach, describe, expect, it } from 'vitest'
import { useServerStatusStore } from '@/store/useServerStatusStore'

const initialState = useServerStatusStore.getInitialState()

describe('useServerStatusStore', () => {
  beforeEach(() => {
    useServerStatusStore.setState(initialState, true)
  })

  it('starts with the server not waking up', () => {
    expect(useServerStatusStore.getState().isWaking).toBe(false)
  })

  it('setWaking turns the waking state on and off', () => {
    useServerStatusStore.getState().setWaking(true)

    expect(useServerStatusStore.getState().isWaking).toBe(true)

    useServerStatusStore.getState().setWaking(false)

    expect(useServerStatusStore.getState().isWaking).toBe(false)
  })
})
