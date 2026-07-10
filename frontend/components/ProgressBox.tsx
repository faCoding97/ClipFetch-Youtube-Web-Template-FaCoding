import type { DownloadJob, ProgressState } from '@/types/media'
import { formatBytes, formatEta, formatSpeed } from '@/lib/format'

const steps: ProgressState[] = ['Queued', 'Preparing', 'Downloading', 'Converting', 'Ready']

const statusToProgressState: Record<DownloadJob['status'], ProgressState> = {
  queued: 'Queued',
  preparing: 'Preparing',
  downloading: 'Downloading',
  converting: 'Converting',
  ready: 'Ready',
  error: 'Error'
}

type ProgressBoxProps = {
  state: ProgressState
  job?: DownloadJob | null
}

export default function ProgressBox({ state, job }: ProgressBoxProps) {
  const currentState = job ? statusToProgressState[job.status] : state
  if (currentState === 'Idle') return null

  const activeIndex = steps.indexOf(currentState)
  const percent = typeof job?.percent === 'number' ? Math.round(job.percent) : currentState === 'Ready' ? 100 : 0

  return (
    <div className="rounded-3xl border border-slate-700/80 bg-slate-950/50 p-4" aria-live="polite">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-white">Real download progress</p>
          <p className="mt-1 text-xs text-slate-500">Keep this page open. The file will download when it is ready.</p>
        </div>
        <p className={`w-fit rounded-full border px-3 py-1 text-sm font-semibold ${currentState === 'Error' ? 'border-red-300/30 bg-red-500/10 text-red-100' : 'border-sky-300/20 bg-sky-400/10 text-sky-100'}`}>
          {currentState}
        </p>
      </div>

      {currentState !== 'Error' ? (
        <div className="mb-4 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-3 rounded-full bg-gradient-to-r from-sky-300 via-cyan-200 to-emerald-300 transition-all duration-500"
            style={{ width: `${Math.max(3, Math.min(100, percent))}%` }}
          />
        </div>
      ) : null}

      {job ? (
        <div className="mb-4 grid gap-2 text-sm sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-slate-500">Progress</p>
            <p className="mt-1 font-semibold text-slate-100">{job.percent !== null ? `${percent}%` : currentState}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-slate-500">Downloaded</p>
            <p className="mt-1 font-semibold text-slate-100">{formatBytes(job.downloaded_bytes)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-slate-500">Speed</p>
            <p className="mt-1 font-semibold text-slate-100">{formatSpeed(job.speed)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-slate-500">ETA</p>
            <p className="mt-1 font-semibold text-slate-100">{formatEta(job.eta)}</p>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {steps.map((step, index) => {
          const isDone = activeIndex >= 0 && index <= activeIndex
          return (
            <div
              key={step}
              className={`rounded-2xl border px-3 py-3 text-center text-xs font-semibold transition ${
                isDone
                  ? 'border-emerald-300/40 bg-emerald-400/10 text-emerald-100'
                  : 'border-slate-700 bg-slate-900/60 text-slate-500'
              }`}
            >
              {step}
            </div>
          )
        })}
      </div>

      {job?.message ? <p className="mt-3 text-xs text-slate-400">{job.message}</p> : null}
    </div>
  )
}
