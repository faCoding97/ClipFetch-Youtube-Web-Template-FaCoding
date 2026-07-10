import DownloaderCard from '@/components/DownloaderCard.client'
import LegalNotice from '@/components/LegalNotice'

export default function HomePage() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <section className="mx-auto flex max-w-5xl flex-col items-center gap-8">
        <div className="max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center rounded-full border border-sky-400/25 bg-sky-400/10 px-4 py-2 text-sm text-sky-100 shadow-glow">
            YouTube + Instagram public-video downloader for permitted content
          </div>
          <h1 className="bg-gradient-to-r from-white via-sky-100 to-emerald-100 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-6xl">
            Paste. Choose quality. Download.
          </h1>
          <p className="mt-4 text-lg text-slate-300 sm:text-xl">
            Download public YouTube and Instagram videos you own or have permission to save.
          </p>
        </div>

        <LegalNotice />
        <DownloaderCard />
      </section>
    </main>
  )
}
