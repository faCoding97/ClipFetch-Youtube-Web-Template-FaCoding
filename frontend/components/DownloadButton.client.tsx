'use client'

import type { DownloadMode, ProgressState } from '@/types/media'

type DownloadButtonProps = {
  mode: DownloadMode
  disabled: boolean
  progress: ProgressState
  onDownload: () => void
}

export default function DownloadButton({ mode, disabled, progress, onDownload }: DownloadButtonProps) {
  const busy = progress !== 'Idle' && progress !== 'Ready'
  const isVideo = mode === 'video'

  return (
    <button
      type="button"
      onClick={onDownload}
      disabled={disabled || busy}
      className={`focus-ring group relative w-full overflow-hidden rounded-3xl px-5 py-5 text-left shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-60 ${
        isVideo
          ? 'bg-gradient-to-r from-sky-300 via-cyan-300 to-emerald-300 text-slate-950 shadow-sky-950/30'
          : 'bg-gradient-to-r from-emerald-300 via-lime-300 to-sky-300 text-slate-950 shadow-emerald-950/30'
      }`}
    >
      <div className="absolute inset-0 bg-white/0 transition group-hover:bg-white/15" />
      <div className="relative flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-800/80">{busy ? 'Processing' : 'Ready when you are'}</p>
          <p className="mt-1 text-lg font-black">{busy ? `${progress}...` : `Download ${isVideo ? 'Video' : 'Audio'}`}</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950/15 text-2xl font-black">
          {busy ? '…' : '↓'}
        </div>
      </div>
    </button>
  )
}
