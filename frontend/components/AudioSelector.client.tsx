'use client'

import type { AudioFormat } from '@/types/media'
import { formatBytes } from '@/lib/format'

type AudioSelectorProps = {
  formats: AudioFormat[]
  selected: AudioFormat | null
  onSelect: (format: AudioFormat) => void
}

function audioTone(format: AudioFormat) {
  if (format.recommended_tag) return format.recommended_tag
  if (format.audio_format === 'original') return 'No conversion'
  if (format.audio_format === 'mp3' && format.audio_quality === '320') return 'Maximum MP3'
  if (format.audio_format === 'mp3' && format.audio_quality === '192') return 'Recommended'
  if (format.audio_format === 'mp3' && format.audio_quality === '128') return 'Small file'
  return 'Native option'
}

function audioIcon(format: AudioFormat) {
  if (format.audio_format === 'original') return '◎'
  if (format.audio_format === 'mp3') return '♪'
  if (format.audio_format === 'm4a') return '◌'
  return '◍'
}

export default function AudioSelector({ formats, selected, onSelect }: AudioSelectorProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-emerald-300/15 bg-gradient-to-br from-emerald-400/10 via-slate-950/50 to-slate-950/70 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-emerald-200/80">Audio download</p>
          <h3 className="mt-1 text-xl font-bold text-white">Choose your audio format</h3>
          <p className="mt-1 text-sm text-slate-400">MP3 192 kbps is the best everyday choice for phones, cars and sharing.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
          <span className="text-slate-400">Default:</span>{' '}
          <strong className="text-emerald-100">MP3 192 kbps</strong>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {formats.map((format) => {
          const active = selected?.label === format.label && selected?.audio_format === format.audio_format && selected?.audio_quality === format.audio_quality
          return (
            <button
              key={`${format.label}-${format.ext}-${format.audio_quality || 'best'}`}
              type="button"
              onClick={() => onSelect(format)}
              className={`focus-ring group relative overflow-hidden rounded-3xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/70 hover:bg-emerald-400/10 ${
                active
                  ? 'border-emerald-300 bg-emerald-400/15 shadow-lg shadow-emerald-950/40'
                  : 'border-slate-700/80 bg-slate-950/45'
              }`}
              aria-pressed={active}
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-300 via-lime-200 to-sky-300 opacity-0 transition group-hover:opacity-80" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl font-black ${active ? 'bg-emerald-300 text-slate-950' : 'bg-slate-800 text-emerald-200'}`}>
                    {audioIcon(format)}
                  </div>
                  <div>
                    <p className="text-base font-bold text-white">{format.label}</p>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200/80">{audioTone(format)}</p>
                  </div>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${active ? 'bg-emerald-300 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                  {active ? 'Selected' : format.ext.toUpperCase()}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">Format</p>
                  <p className="mt-1 font-semibold text-slate-100">{format.ext.toUpperCase()}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">Bitrate</p>
                  <p className="mt-1 font-semibold text-slate-100">
                    {format.audio_quality ? `${format.audio_quality} kbps` : format.abr ? `${Math.round(format.abr)} kbps` : 'Best'}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">Size</p>
                  <p className="mt-1 font-semibold text-slate-100">{formatBytes(format.filesize)}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs text-slate-500">Use for</p>
                  <p className="mt-1 font-semibold text-slate-100">{format.audio_format === 'mp3' ? 'Any device' : 'Best source'}</p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
