export type DownloadMode = 'video' | 'audio'

export type ProgressState = 'Idle' | 'Queued' | 'Preparing' | 'Downloading' | 'Converting' | 'Ready' | 'Error'

export type VideoFormat = {
  format_id: string
  quality: string
  height: number | null
  width: number | null
  fps: number | null
  ext: string
  filesize: number | null
  has_audio: boolean
  has_video: boolean
  label: string
  recommended_tag?: string
}

export type AudioFormat = {
  format_id: string
  label: string
  ext: string
  abr: number | null
  filesize: number | null
  audio_format?: string
  audio_quality?: string
  recommended_tag?: string
}

export type MediaInfoResponse = {
  id: string
  title: string
  thumbnail: string | null
  uploader: string | null
  duration: number | null
  webpage_url: string
  video_formats: VideoFormat[]
  audio_formats: AudioFormat[]
  platform?: 'youtube' | 'instagram' | null
}

export type DownloadPayload = {
  url: string
  mode: DownloadMode
  format_id?: string
  quality?: string
  audio_format?: string
  audio_quality?: string
}

export type DownloadResult = {
  blob: Blob
  filename: string
}

export type DownloadJob = {
  job_id: string
  status: 'queued' | 'preparing' | 'downloading' | 'converting' | 'ready' | 'error'
  percent: number | null
  downloaded_bytes: number | null
  total_bytes: number | null
  speed: number | null
  eta: number | null
  message: string | null
  filename: string | null
  can_download: boolean
  created_at: string | null
  updated_at: string | null
}

export type DownloadHistoryItem = {
  id: string
  title: string
  url: string
  platform: 'youtube' | 'instagram' | null
  mode: DownloadMode
  optionLabel: string
  filename: string
  createdAt: string
}
