'use client'

import { useEffect, useState } from 'react'

export default function PWARegister() {
  const [installReady, setInstallReady] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
      })
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      ;(window as Window & { deferredClipFetchPrompt?: Event }).deferredClipFetchPrompt = event
      setInstallReady(true)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  }, [])

  async function handleInstall() {
    const promptEvent = (window as Window & { deferredClipFetchPrompt?: Event & { prompt?: () => Promise<void> } }).deferredClipFetchPrompt
    if (promptEvent?.prompt) {
      await promptEvent.prompt()
      setInstallReady(false)
    }
  }

  if (!installReady) return null

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="fixed bottom-4 right-4 z-50 rounded-2xl border border-sky-300/30 bg-sky-400 px-4 py-3 text-sm font-black text-slate-950 shadow-2xl shadow-black/30 hover:bg-sky-300"
    >
      Install ClipFetch
    </button>
  )
}
