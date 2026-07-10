import DownloaderCard from '@/components/DownloaderCard.client'
import LegalNotice from '@/components/LegalNotice'

type HomePageProps = {
  searchParams?: {
    title?: string | string[]
    text?: string | string[]
    url?: string | string[]
  }
}

export default function HomePage({ searchParams }: HomePageProps) {
  const readParam = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value
  const sharedText = [readParam(searchParams?.title), readParam(searchParams?.text), readParam(searchParams?.url)].filter(Boolean).join('\n')

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <section className="mx-auto flex max-w-5xl flex-col items-center gap-8">
        <div className="max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center rounded-full border border-sky-400/25 bg-sky-400/10 px-4 py-2 text-sm text-sky-100 shadow-glow">
            ClipFetch 2.0 • YouTube + Instagram public-video downloader
          </div>
          <h1 className="bg-gradient-to-r from-white via-sky-100 to-emerald-100 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-6xl">
            Paste. Choose quality. Download.
          </h1>
          <p className="mt-4 text-lg text-slate-300 sm:text-xl">
            Real progress, smarter quality choices, download history, and installable PWA support.
          </p>
        </div>

        <LegalNotice />
        <DownloaderCard initialText={sharedText} />
      </section>
    </main>
  )
}
