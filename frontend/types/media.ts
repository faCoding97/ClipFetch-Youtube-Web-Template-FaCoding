export type DownloadMode = 'video' | 'audio'

export type ProgressState = 'Idle' | 'Preparing' | 'Downloading' | 'Converting' | 'Ready'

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
}

export type AudioFormat = {
  format_id: string
  label: string
  ext: string
  abr: number | null
  filesize: number | null
  audio_format?: string
  audio_quality?: string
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
