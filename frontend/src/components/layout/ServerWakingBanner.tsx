import { Loader2 } from 'lucide-react'
import { useServerStatusStore } from '@/store/useServerStatusStore'

export const ServerWakingBanner = () => {
  const isWaking = useServerStatusStore((state) => state.isWaking)

  return (
    <div role="status" aria-live="polite">
      {isWaking && (
        <div className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-3 border-b border-neon-cyan bg-card px-4 py-3 text-center font-mono text-xs uppercase tracking-widest text-neon-cyan">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          <span>Waking up the server. This demo runs on a free plan, so the first load can take up to 30 seconds.</span>
        </div>
      )}
    </div>
  )
}
