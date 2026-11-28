import { create } from 'zustand'

interface ServerStatusState {
  isWaking: boolean
  setWaking: (isWaking: boolean) => void
}

export const useServerStatusStore = create<ServerStatusState>((set) => ({
  isWaking: false,

  setWaking: (isWaking) => set({ isWaking })
}))
