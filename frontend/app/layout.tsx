import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'ClipFetch',
  description: 'Paste a YouTube or Instagram public link, choose a legal download option, and download public content you are allowed to use.',
  robots: {
    index: false,
    follow: false
  }
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
