'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import AudioSelector from '@/components/AudioSelector.client'
import DownloadButton from '@/components/DownloadButton.client'
import ErrorBox from '@/components/ErrorBox'
import PasteBox from '@/components/PasteBox.client'
import ProgressBox from '@/components/ProgressBox'
import QualitySelector from '@/components/QualitySelector.client'
import VideoInfoCard from '@/components/VideoInfoCard'
import { downloadMedia, getVideoInfo } from '@/lib/api'
import { extractSupportedUrl } from '@/lib/extractUrl'
import type { AudioFormat, DownloadMode, MediaInfoResponse, ProgressState, VideoFormat } from '@/types/media'

const NO_URL_MESSAGE = "I couldn't find a valid YouTube or Instagram public link in your text."

function pickDefaultVideo(formats: VideoFormat[]) {
  const mp4UpTo1080 = formats
    .filter((format) => format.ext === 'mp4' && (format.height || 0) <= 1080)
    .sort((a, b) => (b.height || 0) - (a.height || 0))[0]

  if (mp4UpTo1080) return mp4UpTo1080

  const bestMp4 = formats
    .filter((format) => format.ext === 'mp4')
    .sort((a, b) => (b.height || 0) - (a.height || 0))[0]

  return bestMp4 || formats[0] || null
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
      audio_quality: '128'
    },
    {
      format_id: 'bestaudio/best',
      label: 'MP3 192 kbps',
      ext: 'mp3',
      abr: 192,
      filesize: null,
      audio_format: 'mp3',
      audio_quality: '192'
    },
    {
      format_id: 'bestaudio/best',
      label: 'MP3 320 kbps',
      ext: 'mp3',
      abr: 320,
      filesize: null,
      audio_format: 'mp3',
      audio_quality: '320'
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
          audio_format: 'original'
        }
      ]
    : []

  const extras = original
    .filter((format) => ['m4a', 'opus'].includes(format.ext))
    .filter((format, index, array) => array.findIndex((item) => item.ext === format.ext) === index)
    .map((format) => ({
      ...format,
      label: format.ext === 'm4a' ? 'M4A if available' : 'OPUS if available',
      audio_format: format.ext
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

export default function DownloaderCard() {
  const [text, setText] = useState('')
  const [detectedUrl, setDetectedUrl] = useState<string | null>(null)
  const [info, setInfo] = useState<MediaInfoResponse | null>(null)
  const [mode, setMode] = useState<DownloadMode>('video')
  const [selectedVideo, setSelectedVideo] = useState<VideoFormat | null>(null)
  const [selectedAudio, setSelectedAudio] = useState<AudioFormat | null>(null)
  const [loadingInfo, setLoadingInfo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clipboardError, setClipboardError] = useState<string | null>(null)
  const [progress, setProgress] = useState<ProgressState>('Idle')
  const requestId = useRef(0)
  const lastFetchedUrl = useRef<string | null>(null)

  const noUrlMessage = text.trim() && !detectedUrl && !loadingInfo ? NO_URL_MESSAGE : null
  const audioOptions = useMemo(() => buildAudioOptions(info), [info])

  async function fetchInfo(url: string) {
    if (lastFetchedUrl.current === url && info) return
    const currentRequest = requestId.current + 1
    requestId.current = currentRequest
    setLoadingInfo(true)
    setError(null)
    setProgress('Idle')

    try {
      const data = await getVideoInfo(url)
      if (requestId.current !== currentRequest) return
      lastFetchedUrl.current = url
      setInfo(data)
      const defaultVideo = pickDefaultVideo(data.video_formats)
      setSelectedVideo(defaultVideo)
      const defaultAudio = buildAudioOptions(data).find((item) => item.audio_format === 'mp3' && item.audio_quality === '192') || null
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
    lastFetchedUrl.current = null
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

    setError(null)
    setProgress('Preparing')

    const convertingTimer = window.setTimeout(() => setProgress('Converting'), 1000)

    try {
      setProgress('Downloading')
      const result = await downloadMedia(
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
      window.clearTimeout(convertingTimer)
      setProgress('Ready')
      triggerBrowserDownload(result.blob, result.filename)
    } catch (err) {
      window.clearTimeout(convertingTimer)
      setProgress('Idle')
      setError(err instanceof Error ? err.message : 'The server could not prepare the file.')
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
          disabled={progress !== 'Idle' && progress !== 'Ready'}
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
                  className={`focus-ring rounded-2xl px-4 py-4 text-left transition ${
                    mode === 'video'
                      ? 'bg-sky-400 text-slate-950 shadow-lg shadow-sky-950/40'
                      : 'bg-white/[0.03] text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="block text-sm font-black">Video</span>
                  <span className={`mt-1 block text-xs ${mode === 'video' ? 'text-slate-800' : 'text-slate-500'}`}>MP4, HD, Full HD, 4K when available</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('audio')}
                  className={`focus-ring rounded-2xl px-4 py-4 text-left transition ${
                    mode === 'audio'
                      ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/40'
                      : 'bg-white/[0.03] text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="block text-sm font-black">Audio</span>
                  <span className={`mt-1 block text-xs ${mode === 'audio' ? 'text-slate-800' : 'text-slate-500'}`}>Original, MP3 128/192/320, M4A, OPUS</span>
                </button>
              </div>

              {mode === 'video' ? (
                <QualitySelector formats={info.video_formats} selected={selectedVideo} onSelect={setSelectedVideo} />
              ) : (
                <AudioSelector formats={audioOptions} selected={selectedAudio} onSelect={setSelectedAudio} />
              )}
            </section>

            <ProgressBox state={progress} />
            <DownloadButton
              mode={mode}
              disabled={mode === 'video' ? !selectedVideo : !selectedAudio}
              progress={progress}
              onDownload={handleDownload}
            />
          </>
        ) : null}
      </div>
    </div>
  )
}
