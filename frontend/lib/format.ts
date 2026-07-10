export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds < 0) return 'Unknown duration'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatBytes(bytes: number | null | undefined) {
  if (!bytes || bytes <= 0) return 'Size unknown'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex += 1
  }
  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
}

export function formatSpeed(bytesPerSecond: number | null | undefined) {
  if (!bytesPerSecond || bytesPerSecond <= 0) return 'Speed unknown'
  return `${formatBytes(bytesPerSecond)}/s`
}

export function formatEta(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined || seconds < 0) return 'ETA unknown'
  if (seconds < 60) return `${Math.round(seconds)}s left`
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  if (m < 60) return `${m}m ${s}s left`
  const h = Math.floor(m / 60)
  return `${h}h ${m % 60}m left`
}

export function safeDownloadName(filename: string) {
  return filename
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180) || 'clipfetch-download'
}
