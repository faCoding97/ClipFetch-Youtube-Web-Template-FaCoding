import type { ReactNode } from 'react'
import type { MediaInfoResponse } from '@/types/media'
import { formatDuration } from '@/lib/format'

type VideoInfoCardProps = {
  info: MediaInfoResponse
  actions?: ReactNode
}

function platformLabel(platform?: MediaInfoResponse['platform']) {
  if (platform === 'instagram') return 'Instagram'
  return 'YouTube'
}

function platformTone(platform?: MediaInfoResponse['platform']) {
  if (platform === 'instagram') return 'border-pink-300/25 bg-pink-400/10 text-pink-100'
  return 'border-red-300/25 bg-red-400/10 text-red-100'
}

export default function VideoInfoCard({ info, actions }: VideoInfoCardProps) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-950/35">
      <div className="grid gap-4 p-4 sm:grid-cols-[190px_1fr]">
        <div className="aspect-video overflow-hidden rounded-2xl bg-slate-900 shadow-inner shadow-black/30">
          {info.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={info.thumbnail} alt="Video thumbnail" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-slate-500">No thumbnail</div>
          )}
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-xs font-bold ${platformTone(info.platform)}`}>
              {platformLabel(info.platform)}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300">
              {formatDuration(info.duration)}
            </span>
          </div>

          <div>
            <h2 className="line-clamp-2 text-lg font-semibold leading-7 text-white">{info.title}</h2>
            <p className="mt-1 text-sm text-slate-400">{info.uploader || 'Unknown creator'}</p>
          </div>

          <a
            href={info.webpage_url}
            target="_blank"
            rel="noreferrer"
            className="focus-ring inline-flex max-w-full rounded-lg text-sm text-sky-200 underline decoration-sky-400/60 underline-offset-4 hover:text-sky-100"
          >
            <span className="truncate">{info.webpage_url}</span>
          </a>

          {actions ? <div className="flex flex-wrap gap-2 pt-1">{actions}</div> : null}
        </div>
      </div>
    </section>
  )
}
