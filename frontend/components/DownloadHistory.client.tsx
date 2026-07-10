'use client'

import type { DownloadHistoryItem } from '@/types/media'

type DownloadHistoryProps = {
  items: DownloadHistoryItem[]
  onUse: (item: DownloadHistoryItem) => void
  onClear: () => void
}

function platformLabel(platform: DownloadHistoryItem['platform']) {
  if (platform === 'instagram') return 'Instagram'
  if (platform === 'youtube') return 'YouTube'
  return 'Public link'
}

export default function DownloadHistory({ items, onUse, onClear }: DownloadHistoryProps) {
  if (!items.length) return null

  return (
    <section className="rounded-3xl border border-white/10 bg-slate-950/40 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-white">Recent downloads</p>
          <p className="mt-1 text-xs text-slate-500">Saved only in this browser.</p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="focus-ring rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
        >
          Clear
        </button>
      </div>
      <div className="space-y-2">
        {items.slice(0, 5).map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => onUse(item)}
            className="focus-ring flex w-full flex-col gap-2 rounded-2xl border border-slate-800 bg-white/[0.03] p-3 text-left transition hover:border-sky-300/40 hover:bg-sky-400/10 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-100">{item.title}</p>
              <p className="mt-1 text-xs text-slate-500">
                {platformLabel(item.platform)} • {item.optionLabel} • {new Date(item.createdAt).toLocaleString()}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">Use again</span>
          </button>
        ))}
      </div>
    </section>
  )
}
