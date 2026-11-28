import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { SERVER_MAX_RETRIES, SERVER_RETRY_DELAY_MS, SERVER_SLOW_AFTER_MS } from '@/constants'
import { useServerStatusStore } from '@/store/useServerStatusStore'

type TrackedConfig = InternalAxiosRequestConfig & { _wakeRetries?: number }

const UNAVAILABLE_STATUSES = [502, 503, 504]
const REFRESH_ENDPOINT = '/api/auth/refresh'

let pending = 0
let hasResponded = false
let timer: ReturnType<typeof setTimeout> | undefined

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const stopTimer = () => {
  clearTimeout(timer)
  timer = undefined
}

const requestStarted = () => {
  pending += 1

  if (!hasResponded && timer === undefined) {
    timer = setTimeout(() => useServerStatusStore.getState().setWaking(true), SERVER_SLOW_AFTER_MS)
  }
}

const requestFinished = (serverResponded: boolean) => {
  pending = Math.max(pending - 1, 0)

  if (serverResponded) {
    hasResponded = true
  }

  if (hasResponded || pending === 0) {
    stopTimer()
    useServerStatusStore.getState().setWaking(false)
  }
}

const isUnavailable = (error: AxiosError) =>
  !axios.isCancel(error) && (!error.response || UNAVAILABLE_STATUSES.includes(error.response.status))

const canRetry = (config: TrackedConfig) => {
  const isSafeToRepeat = config.method?.toLowerCase() === 'get' || config.url?.includes(REFRESH_ENDPOINT)

  return Boolean(isSafeToRepeat) && (config._wakeRetries ?? 0) < SERVER_MAX_RETRIES
}

export const resetServerStatus = () => {
  stopTimer()
  pending = 0
  hasResponded = false
  useServerStatusStore.getState().setWaking(false)
}

export const trackServerStatus = (instance: AxiosInstance) => {
  instance.interceptors.request.use((config) => {
    if (!(config as TrackedConfig)._wakeRetries) {
      requestStarted()
    }

    return config
  })

  instance.interceptors.response.use(
    (response) => {
      requestFinished(true)

      return response
    },
    async (error: AxiosError) => {
      const config = error.config as TrackedConfig | undefined

      if (config && isUnavailable(error) && canRetry(config)) {
        config._wakeRetries = (config._wakeRetries ?? 0) + 1
        await sleep(SERVER_RETRY_DELAY_MS * config._wakeRetries)

        return instance(config)
      }

      requestFinished(Boolean(error.response) && !isUnavailable(error))

      return Promise.reject(error)
    }
  )
}
