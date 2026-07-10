import type { DownloadJob, DownloadPayload, DownloadResult, MediaInfoResponse } from '@/types/media'
import { safeDownloadName } from './format'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function parseApiError(response: Response) {
  try {
    const data = await response.json()
    return data?.detail || data?.message || 'The server could not prepare the file.'
  } catch {
    return 'The server could not prepare the file.'
  }
}

export async function getVideoInfo(url: string): Promise<MediaInfoResponse> {
  const response = await fetch(`${API_URL}/api/info`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url })
  })

  if (!response.ok) {
    throw new Error(await parseApiError(response))
  }

  const data = await response.json()
  if (!data?.id || !data?.webpage_url || !Array.isArray(data.video_formats)) {
    throw new Error('The server could not prepare the file.')
  }
  return data as MediaInfoResponse
}

function getFilenameFromDisposition(disposition: string | null) {
  if (!disposition) return 'clipfetch-download'

  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    return safeDownloadName(decodeURIComponent(utf8Match[1].replace(/"/g, '')))
  }

  const regularMatch = disposition.match(/filename="?([^";]+)"?/i)
  if (regularMatch?.[1]) {
    return safeDownloadName(regularMatch[1])
  }

  return 'clipfetch-download'
}

export async function downloadMedia(payload: DownloadPayload): Promise<DownloadResult> {
  const response = await fetch(`${API_URL}/api/download`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })

  if (!response.ok) {
    throw new Error(await parseApiError(response))
  }

  const blob = await response.blob()
  if (!blob.size) {
    throw new Error('The server could not prepare the file.')
  }

  return {
    blob,
    filename: getFilenameFromDisposition(response.headers.get('Content-Disposition'))
  }
}

export async function createDownloadJob(payload: DownloadPayload): Promise<DownloadJob> {
  const response = await fetch(`${API_URL}/api/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })

  if (!response.ok) {
    throw new Error(await parseApiError(response))
  }

  return (await response.json()) as DownloadJob
}

export async function getDownloadJob(jobId: string): Promise<DownloadJob> {
  const response = await fetch(`${API_URL}/api/jobs/${jobId}`)

  if (!response.ok) {
    throw new Error(await parseApiError(response))
  }

  return (await response.json()) as DownloadJob
}

export async function downloadJobFile(jobId: string): Promise<DownloadResult> {
  const response = await fetch(`${API_URL}/api/jobs/${jobId}/file`)

  if (!response.ok) {
    throw new Error(await parseApiError(response))
  }

  const blob = await response.blob()
  if (!blob.size) {
    throw new Error('The server could not prepare the file.')
  }

  return {
    blob,
    filename: getFilenameFromDisposition(response.headers.get('Content-Disposition'))
  }
}
