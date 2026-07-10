import type { ProgressState } from '@/types/media'

const steps: ProgressState[] = ['Preparing', 'Downloading', 'Converting', 'Ready']

type ProgressBoxProps = {
  state: ProgressState
}

export default function ProgressBox({ state }: ProgressBoxProps) {
  if (state === 'Idle') return null

  const activeIndex = steps.indexOf(state)

  return (
    <div className="rounded-3xl border border-slate-700/80 bg-slate-950/40 p-4" aria-live="polite">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-white">Download status</p>
          <p className="mt-1 text-xs text-slate-500">Keep this page open until the file is ready.</p>
        </div>
        <p className="rounded-full border border-sky-300/20 bg-sky-400/10 px-3 py-1 text-sm font-semibold text-sky-100">{state}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((step, index) => {
          const isDone = index <= activeIndex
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
    </div>
  )
}
