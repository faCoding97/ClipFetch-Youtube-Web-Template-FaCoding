'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import AudioSelector from '@/components/AudioSelector.client'
import DownloadButton from '@/components/DownloadButton.client'
import DownloadHistory from '@/components/DownloadHistory.client'
import ErrorBox from '@/components/ErrorBox'
import PasteBox from '@/components/PasteBox.client'
import ProgressBox from '@/components/ProgressBox'
import QualitySelector from '@/components/QualitySelector.client'
import VideoInfoCard from '@/components/VideoInfoCard'
import { createDownloadJob, downloadJobFile, getDownloadJob, getVideoInfo } from '@/lib/api'
import { extractSupportedUrl } from '@/lib/extractUrl'
import type { AudioFormat, DownloadHistoryItem, DownloadJob, DownloadMode, MediaInfoResponse, ProgressState, VideoFormat } from '@/types/media'

const NO_URL_MESSAGE = "I couldn't find a valid YouTube or Instagram public link in your text."
const HISTORY_KEY = 'clipfetch-download-history-v2'

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function jobToProgressState(job: DownloadJob | null): ProgressState {
  if (!job) return 'Idle'
  if (job.status === 'queued') return 'Queued'
  if (job.status === 'preparing') return 'Preparing'
  if (job.status === 'downloading') return 'Downloading'
  if (job.status === 'converting') return 'Converting'
  if (job.status === 'ready') return 'Ready'
  return 'Error'
}

function withSmartVideoTags(formats: VideoFormat[]) {
  const bestHeight = [...formats].sort((a, b) => (b.height || 0) - (a.height || 0))[0]?.height || null
  return formats.map((format) => {
    let recommended_tag: string | undefined
    if ((format.height || 0) === 1080) recommended_tag = 'Recommended'
    else if ((format.height || 0) === 720) recommended_tag = 'Best balance'
    else if (bestHeight && format.height === bestHeight && bestHeight > 1080) recommended_tag = 'Best quality'
    else if ((format.height || 0) <= 480) recommended_tag = 'Small file'
    return { ...format, recommended_tag }
  })
}

function pickDefaultVideo(formats: VideoFormat[]) {
  const tagged = withSmartVideoTags(formats)
  const recommended1080 = tagged.find((format) => format.height === 1080 && format.ext === 'mp4')
  if (recommended1080) return recommended1080

  const balanced720 = tagged.find((format) => format.height === 720 && format.ext === 'mp4')
  if (balanced720) return balanced720

  const mp4UpTo1080 = tagged
    .filter((format) => format.ext === 'mp4' && (format.height || 0) <= 1080)
    .sort((a, b) => (b.height || 0) - (a.height || 0))[0]

  if (mp4UpTo1080) return mp4UpTo1080

  const bestMp4 = tagged
    .filter((format) => format.ext === 'mp4')
    .sort((a, b) => (b.height || 0) - (a.height || 0))[0]

  return bestMp4 || tagged[0] || null
}

function buildAudioOptions(info: MediaInfoResponse | null): AudioFormat[] {
  const original = info?.audio_formats || []
  const baseOriginal = original[0]
  const fixedOptions: AudioFormat[] = [
    {
      format_id: 'bestaudio/best',
      label: 'MP3 128 kbps',
      ext: 'mp3',
      abr: 128,
      filesize: null,
      audio_format: 'mp3',
      audio_quality: '128',
      recommended_tag: 'Small file'
    },
    {
      format_id: 'bestaudio/best',
      label: 'MP3 192 kbps',
      ext: 'mp3',
      abr: 192,
      filesize: null,
      audio_format: 'mp3',
      audio_quality: '192',
      recommended_tag: 'Recommended'
    },
    {
      format_id: 'bestaudio/best',
      label: 'MP3 320 kbps',
      ext: 'mp3',
      abr: 320,
      filesize: null,
      audio_format: 'mp3',
      audio_quality: '320',
      recommended_tag: 'Best MP3'
    }
  ]

  const originalOptions: AudioFormat[] = baseOriginal
    ? [
        {
          format_id: baseOriginal.format_id || 'bestaudio/best',
          label: 'Original best audio',
          ext: baseOriginal.ext || 'webm',
          abr: baseOriginal.abr || null,
          filesize: baseOriginal.filesize || null,
          audio_format: 'original',
          recommended_tag: 'No conversion'
        }
      ]
    : []

  const extras = original
    .filter((format) => ['m4a', 'opus'].includes(format.ext))
    .filter((format, index, array) => array.findIndex((item) => item.ext === format.ext) === index)
    .map((format) => ({
      ...format,
      label: format.ext === 'm4a' ? 'M4A if available' : 'OPUS if available',
      audio_format: format.ext,
      recommended_tag: 'Native option'
    }))

  return [...originalOptions, ...fixedOptions, ...extras]
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function loadHistory(): DownloadHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, 10) : []
  } catch {
    return []
  }
}

function saveHistory(items: DownloadHistoryItem[]) {
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 10)))
}

type DownloaderCardProps = {
  initialText?: string
}

export default function DownloaderCard({ initialText = '' }: DownloaderCardProps) {
  const [text, setText] = useState(initialText)
  const [detectedUrl, setDetectedUrl] = useState<string | null>(null)
  const [info, setInfo] = useState<MediaInfoResponse | null>(null)
  const [mode, setMode] = useState<DownloadMode>('video')
  const [selectedVideo, setSelectedVideo] = useState<VideoFormat | null>(null)
  const [selectedAudio, setSelectedAudio] = useState<AudioFormat | null>(null)
  const [loadingInfo, setLoadingInfo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clipboardError, setClipboardError] = useState<string | null>(null)
  const [progress, setProgress] = useState<ProgressState>('Idle')
  const [job, setJob] = useState<DownloadJob | null>(null)
  const [history, setHistory] = useState<DownloadHistoryItem[]>([])
  const [downloading, setDownloading] = useState(false)
  const requestId = useRef(0)
  const lastFetchedUrl = useRef<string | null>(null)

  const noUrlMessage = text.trim() && !detectedUrl && !loadingInfo ? NO_URL_MESSAGE : null
  const audioOptions = useMemo(() => buildAudioOptions(info), [info])
  const videoOptions = useMemo(() => withSmartVideoTags(info?.video_formats || []), [info])

  useEffect(() => {
    setHistory(loadHistory())
  }, [])

  async function fetchInfo(url: string) {
    if (lastFetchedUrl.current === url && info) return
    const currentRequest = requestId.current + 1
    requestId.current = currentRequest
    setLoadingInfo(true)
    setError(null)
    setProgress('Idle')
    setJob(null)

    try {
      const data = await getVideoInfo(url)
      if (requestId.current !== currentRequest) return
      const taggedVideoInfo = { ...data, video_formats: withSmartVideoTags(data.video_formats) }
      lastFetchedUrl.current = url
      setInfo(taggedVideoInfo)
      setSelectedVideo(pickDefaultVideo(taggedVideoInfo.video_formats))
      const defaultAudio = buildAudioOptions(taggedVideoInfo).find((item) => item.audio_format === 'mp3' && item.audio_quality === '192') || null
      setSelectedAudio(defaultAudio)
    } catch (err) {
      if (requestId.current !== currentRequest) return
      setInfo(null)
      setSelectedVideo(null)
      setSelectedAudio(null)
      setError(err instanceof Error ? err.message : 'The server could not prepare the file.')
    } finally {
      if (requestId.current === currentRequest) setLoadingInfo(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const url = extractSupportedUrl(text)
      setDetectedUrl(url)
      setClipboardError(null)

      if (!url) {
        setInfo(null)
        setSelectedVideo(null)
        setSelectedAudio(null)
        lastFetchedUrl.current = null
        setProgress('Idle')
        setJob(null)
        return
      }

      void fetchInfo(url)
    }, 700)

    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  async function handlePasteFromClipboard() {
    setClipboardError(null)
    setError(null)

    try {
      if (!navigator.clipboard?.readText) {
        throw new Error('Clipboard unavailable')
      }
      const clipboardText = await navigator.clipboard.readText()
      setText(clipboardText)
      const url = extractSupportedUrl(clipboardText)
      setDetectedUrl(url)
      if (url) void fetchInfo(url)
    } catch {
      setClipboardError('Clipboard access was blocked. Please press Ctrl+V instead.')
    }
  }

  function handleClear() {
    setText('')
    setDetectedUrl(null)
    setInfo(null)
    setSelectedVideo(null)
    setSelectedAudio(null)
    setError(null)
    setClipboardError(null)
    setProgress('Idle')
    setJob(null)
    lastFetchedUrl.current = null
  }

  function rememberDownload(filename: string, optionLabel: string) {
    if (!info || !detectedUrl) return
    const nextItem: DownloadHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: info.title,
      url: detectedUrl,
      platform: info.platform || null,
      mode,
      optionLabel,
      filename,
      createdAt: new Date().toISOString()
    }
    const next = [nextItem, ...history.filter((item) => item.url !== detectedUrl || item.optionLabel !== optionLabel)].slice(0, 10)
    setHistory(next)
    saveHistory(next)
  }

  function handleHistoryUse(item: DownloadHistoryItem) {
    setText(item.url)
    setMode(item.mode)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleDownload() {
    if (!detectedUrl) {
      setError(NO_URL_MESSAGE)
      return
    }

    if (mode === 'video' && !selectedVideo) {
      setError('This format is not available.')
      return
    }

    if (mode === 'audio' && !selectedAudio) {
      setError('This format is not available.')
      return
    }

    const optionLabel = mode === 'video' ? selectedVideo?.label || selectedVideo?.quality || 'Video' : selectedAudio?.label || 'Audio'
    setError(null)
    setDownloading(true)
    setProgress('Queued')
    setJob(null)

    try {
      const createdJob = await createDownloadJob(
        mode === 'video'
          ? {
              url: detectedUrl,
              mode: 'video',
              format_id: selectedVideo?.format_id,
              quality: selectedVideo?.quality
            }
          : {
              url: detectedUrl,
              mode: 'audio',
              audio_format: selectedAudio?.audio_format || selectedAudio?.ext || 'mp3',
              audio_quality: selectedAudio?.audio_quality || undefined,
              format_id: selectedAudio?.format_id
            }
      )

      setJob(createdJob)
      setProgress(jobToProgressState(createdJob))

      let currentJob = createdJob
      for (let attempt = 0; attempt < 1800; attempt += 1) {
        if (currentJob.status === 'ready') break
        if (currentJob.status === 'error') throw new Error(currentJob.message || 'The server could not prepare the file.')
        await delay(1200)
        currentJob = await getDownloadJob(createdJob.job_id)
        setJob(currentJob)
        setProgress(jobToProgressState(currentJob))
      }

      if (currentJob.status !== 'ready') {
        throw new Error('The server could not prepare the file.')
      }

      const result = await downloadJobFile(currentJob.job_id)
      setProgress('Ready')
      triggerBrowserDownload(result.blob, result.filename)
      rememberDownload(result.filename, optionLabel)
    } catch (err) {
      setProgress('Idle')
      setError(err instanceof Error ? err.message : 'The server could not prepare the file.')
    } finally {
      setDownloading(false)
    }
  }

  const actions = info ? (
    <>
      <button
        type="button"
        onClick={() => navigator.clipboard?.writeText(info.title)}
        className="focus-ring rounded-lg border border-slate-600 px-3 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800"
      >
        Copy title
      </button>
      <a
        href={info.webpage_url}
        target="_blank"
        rel="noreferrer"
        className="focus-ring rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-white"
      >
        Open original
      </a>
    </>
  ) : null

  return (
    <div className="w-full max-w-5xl rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-2xl shadow-black/30 backdrop-blur sm:p-7">
      <div className="space-y-6">
        <PasteBox
          value={text}
          detectedUrl={detectedUrl}
          noUrlMessage={noUrlMessage}
          onChange={setText}
          onPasteFromClipboard={handlePasteFromClipboard}
          onClear={handleClear}
          disabled={downloading}
        />

        <ErrorBox message={clipboardError || error} />

        {loadingInfo ? (
          <div className="rounded-2xl border border-slate-700 bg-slate-950/40 p-5 text-sm text-slate-200" aria-live="polite">
            Checking available qualities...
          </div>
        ) : null}

        {info ? (
          <>
            <VideoInfoCard info={info} actions={actions} />

            <section className="space-y-4">
              <div className="grid gap-3 rounded-3xl border border-white/10 bg-slate-950/45 p-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('video')}
                  disabled={downloading}
                  className={`focus-ring rounded-2xl px-4 py-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    mode === 'video'
                      ? 'bg-sky-400 text-slate-950 shadow-lg shadow-sky-950/40'
                      : 'bg-white/[0.03] text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="block text-sm font-black">Video</span>
                  <span className={`mt-1 block text-xs ${mode === 'video' ? 'text-slate-800' : 'text-slate-500'}`}>Smart picks: Recommended, Best quality, Small file</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('audio')}
                  disabled={downloading}
                  className={`focus-ring rounded-2xl px-4 py-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    mode === 'audio'
                      ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/40'
                      : 'bg-white/[0.03] text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="block text-sm font-black">Audio</span>
                  <span className={`mt-1 block text-xs ${mode === 'audio' ? 'text-slate-800' : 'text-slate-500'}`}>Recommended MP3 192, original, M4A, OPUS</span>
                </button>
              </div>

              {mode === 'video' ? (
                <QualitySelector formats={videoOptions} selected={selectedVideo} onSelect={setSelectedVideo} />
              ) : (
                <AudioSelector formats={audioOptions} selected={selectedAudio} onSelect={setSelectedAudio} />
              )}
            </section>

            <ProgressBox state={progress} job={job} />
            <DownloadButton
              mode={mode}
              disabled={downloading || (mode === 'video' ? !selectedVideo : !selectedAudio)}
              progress={progress}
              onDownload={handleDownload}
            />
          </>
        ) : null}

        <DownloadHistory
          items={history}
          onUse={handleHistoryUse}
          onClear={() => {
            setHistory([])
            saveHistory([])
          }}
        />
      </div>
    </div>
  )
}
