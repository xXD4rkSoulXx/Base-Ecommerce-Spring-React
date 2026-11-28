import { beforeEach, describe, expect, it, vi } from 'vitest'

const start = vi.fn()
const stop = vi.fn()

const load = async () => {
  vi.resetModules()
  vi.doMock('@/demo/worker', () => ({ worker: { start, stop } }))

  return import('@/demo/startDemo')
}

describe('startDemo', () => {
  beforeEach(() => {
    start.mockReset().mockResolvedValue(undefined)
    stop.mockReset()
  })

  it('startDemo: starts the worker quietly', async () => {
    const { startDemo } = await load()

    await startDemo()

    expect(start).toHaveBeenCalledExactlyOnceWith({ quiet: true })
  })

  it('startDemo: starts the worker only once when called several times at the same time', async () => {
    const { startDemo } = await load()

    await Promise.all([startDemo(), startDemo(), startDemo()])

    expect(start).toHaveBeenCalledOnce()
  })

  it('startDemo: does not start again once it is running', async () => {
    const { startDemo } = await load()

    await startDemo()
    await startDemo()

    expect(start).toHaveBeenCalledOnce()
  })

  it('startDemo: fails when the worker cannot start and lets the next call try again', async () => {
    start.mockRejectedValueOnce(new Error('worker failed'))
    const { startDemo } = await load()

    await expect(startDemo()).rejects.toThrow('worker failed')
    await expect(startDemo()).resolves.toBeUndefined()

    expect(start).toHaveBeenCalledTimes(2)
  })
})

describe('stopDemo', () => {
  beforeEach(() => {
    start.mockReset().mockResolvedValue(undefined)
    stop.mockReset()
  })

  it('stopDemo: stops the worker', async () => {
    const { startDemo, stopDemo } = await load()
    await startDemo()

    stopDemo()

    expect(stop).toHaveBeenCalledOnce()
  })

  it('stopDemo: allows the demo to start again', async () => {
    const { startDemo, stopDemo } = await load()
    await startDemo()

    stopDemo()
    await startDemo()

    expect(start).toHaveBeenCalledTimes(2)
  })

  it('stopDemo: does nothing when the demo never started', async () => {
    const { stopDemo } = await load()

    expect(() => stopDemo()).not.toThrow()
    expect(stop).not.toHaveBeenCalled()
  })
})
