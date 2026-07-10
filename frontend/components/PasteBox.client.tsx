'use client'

type PasteBoxProps = {
  value: string
  detectedUrl: string | null
  noUrlMessage: string | null
  onChange: (value: string) => void
  onPasteFromClipboard: () => void
  onClear: () => void
  disabled?: boolean
}

export default function PasteBox({
  value,
  detectedUrl,
  noUrlMessage,
  onChange,
  onPasteFromClipboard,
  onClear,
  disabled
}: PasteBoxProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="media-input" className="block text-sm font-medium text-slate-200">
          YouTube or Instagram public link
        </label>
        <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-400 sm:inline-flex">
          Auto-detects first valid link
        </span>
      </div>
      <textarea
        id="media-input"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Paste a YouTube or Instagram public link, or any text containing one..."
        className="focus-ring min-h-36 w-full resize-y rounded-3xl border border-slate-700 bg-slate-950/70 px-4 py-4 text-base text-white shadow-inner shadow-black/20 placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-70"
        aria-describedby="url-detection-status"
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onPasteFromClipboard}
          disabled={disabled}
          className="focus-ring rounded-2xl bg-sky-400 px-4 py-3 text-sm font-black text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Paste from Clipboard
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={disabled && !value}
          className="focus-ring rounded-2xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Clear
        </button>
      </div>

      <div id="url-detection-status" aria-live="polite" className="min-h-6 text-sm">
        {detectedUrl ? (
          <p className="rounded-2xl border border-emerald-300/15 bg-emerald-400/10 px-3 py-2 text-emerald-100">
            I found this link:{' '}
            <span className="break-all font-medium text-emerald-50">{detectedUrl}</span>
          </p>
        ) : noUrlMessage ? (
          <p className="rounded-2xl border border-amber-300/15 bg-amber-400/10 px-3 py-2 text-amber-100">{noUrlMessage}</p>
        ) : null}
      </div>
    </div>
  )
}
