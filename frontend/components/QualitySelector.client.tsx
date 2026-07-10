'use client'

import type { VideoFormat } from '@/types/media'
import { formatBytes } from '@/lib/format'

type QualitySelectorProps = {
  formats: VideoFormat[]
  selected: VideoFormat | null
  onSelect: (format: VideoFormat) => void
}

function qualityLevel(height: number | null) {
  if (!height) return 'Auto'
  if (height >= 2160) return 'Ultra 4K'
  if (height >= 1440) return 'Quad HD'
  if (height >= 1080) return 'Full HD'
  if (height >= 720) return 'HD'
  return 'Compact'
}

function resolution(format: VideoFormat) {
  if (format.width && format.height) return `${format.width} × ${format.height}`
  return format.quality
}

function smartTag(format: VideoFormat, bestHeight: number | null) {
  if (format.recommended_tag) return format.recommended_tag
  if ((format.height || 0) === bestHeight && bestHeight && bestHeight > 1080) return 'Best quality'
  if ((format.height || 0) === 1080) return 'Recommended'
  if ((format.height || 0) === 720) return 'Best balance'
  if ((format.height || 0) <= 480) return 'Small file'
  return null
}

export default function QualitySelector({ formats, selected, onSelect }: QualitySelectorProps) {
  if (!formats.length) {
    return <p className="rounded-2xl border border-slate-700 bg-slate-950/40 p-5 text-sm text-slate-300">This format is not available.</p>
  }

  const best = [...formats].sort((a, b) => (b.height || 0) - (a.height || 0))[0]
  const bestHeight = best?.height || null

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-sky-300/15 bg-gradient-to-br from-sky-400/10 via-slate-950/50 to-slate-950/70 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-200/80">Video download</p>
          <h3 className="mt-1 text-xl font-bold text-white">Choose your video quality</h3>
          <p className="mt-1 text-sm text-slate-400">Higher quality looks better but can take longer and use more data.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
          <span className="text-slate-400">Best found:</span>{' '}
          <strong className="text-sky-100">{best?.quality || 'Auto'}</strong>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {formats.map((format) => {
          const active = selected?.format_id === format.format_id
          const tag = smartTag(format, bestHeight)
          return (
            <button
              key={`${format.quality}-${format.format_id}`}
              type="button"
              onClick={() => onSelect(format)}
              className={`focus-ring group relative overflow-hidden rounded-3xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-sky-300/70 hover:bg-sky-400/10 ${
                active
                  ? 'border-sky-300 bg-sky-400/15 shadow-lg shadow-sky-950/40'
                  : 'border-slate-700/80 bg-slate-950/45'
              }`}
              aria-pressed={active}
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-300 via-cyan-200 to-emerald-300 opacity-0 transition group-hover:opacity-80" />
              {tag ? (
                <div className="mb-3 inline-flex rounded-full border border-sky-300/25 bg-sky-400/10 px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-sky-100">
                  {tag}
                </div>
              ) : null}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-2xl font-black tracking-tight text-white">{format.quality}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-sky-200/80">{qualityLevel(format.height)}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${active ? 'bg-sky-300 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                  {active ? 'Selected' : format.ext.toUpperCase()}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">Resolution</p>
                  <p className="mt-1 font-semibold text-slate-100">{resolution(format)}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">FPS</p>
                  <p className="mt-1 font-semibold text-slate-100">{format.fps ? Math.round(format.fps) : 'Auto'}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">Size</p>
                  <p className="mt-1 font-semibold text-slate-100">{formatBytes(format.filesize)}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">Audio</p>
                  <p className="mt-1 font-semibold text-slate-100">{format.has_audio ? 'Included' : 'Merged'}</p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
