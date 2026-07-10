import Image from "next/image";
import DownloaderCard from "@/components/DownloaderCard.client";
import LegalNotice from "@/components/LegalNotice";

type HomePageProps = {
  searchParams?: {
    title?: string | string[];
    text?: string | string[];
    url?: string | string[];
  };
};

export default function HomePage({ searchParams }: HomePageProps) {
  const readParam = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;

  const sharedText = [
    readParam(searchParams?.title),
    readParam(searchParams?.text),
    readParam(searchParams?.url),
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <section className="mx-auto flex max-w-5xl flex-col items-center gap-8">
        <div className="max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center rounded-full border border-sky-400/25 bg-sky-400/10 px-4 py-2 text-sm text-sky-100 shadow-glow">
            YouTube + Instagram downloader - FaCoding
          </div>

          <h1 className="bg-gradient-to-r from-white via-sky-100 to-emerald-100 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-6xl">
            Paste. Choose quality. Download.
          </h1>

          <p className="mt-4 text-lg text-slate-300 sm:text-xl">
            Real progress, smarter quality choices, download history, and
            installable PWA support.
          </p>
        </div>

        <LegalNotice />
        <DownloaderCard initialText={sharedText} />

        <footer className="flex w-full items-center justify-center gap-2 pt-4 text-center text-sm text-slate-500">
          <span className="whitespace-nowrap">Written by:</span>

          <a
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-slate-300 transition hover:text-white"
            href="https://elixcode.com/"
            target="_blank"
            rel="noopener noreferrer">
            <img
              src="/logo/elix-logo.png"
              alt=""
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span>Elix Code</span>
          </a>
        </footer>
      </section>
    </main>
  );
}
