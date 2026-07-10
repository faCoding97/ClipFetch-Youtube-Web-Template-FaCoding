import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import PWARegister from '@/components/PWARegister.client'
import './globals.css'

export const metadata: Metadata = {
  title: 'ClipFetch 2.0',
  description: 'Paste a YouTube or Instagram public link, choose a legal download option, and download public content you are allowed to use.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'ClipFetch'
  },
  robots: {
    index: false,
    follow: false
  }
}

export const viewport: Viewport = {
  themeColor: '#38BDF8',
  width: 'device-width',
  initialScale: 1
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <PWARegister />
      </body>
    </html>
  )
}
