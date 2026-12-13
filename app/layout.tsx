import type { Metadata, Viewport } from 'next'
import { Geist, Instrument_Serif } from 'next/font/google'
import './globals.css'
import { DESCRIPTION, KEYWORDS, SITE, TITLE } from '@/lib/site'

const serif = Instrument_Serif({
  variable: '--font-instrument',
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
})

const sans = Geist({
  variable: '--font-geist',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
})


export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: '%s | Parth Avhad' },
  description: DESCRIPTION,
  keywords: KEYWORDS,
  authors: [{ name: 'Parth Avhad', url: SITE }],
  creator: 'Parth Avhad',
  category: 'Web design and development',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
  openGraph: {
    type: 'website',
    url: SITE,
    siteName: 'Parth Avhad',
    locale: 'en_IN',
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Websites by Parth Avhad: a ribbon of project screenshots flowing through the headline' }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/og-image.jpg'] },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#e8e1d4',
  colorScheme: 'light',
}

/*
 * Runs before first paint so the tall scroll layout is in place from the start
 * (no layout shift). WebGL + no reduced-motion preference → `gl`; otherwise the
 * page is a plain document.
 */
const BOOT = `(function(){var d=document.documentElement;d.classList.add('js');try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var c=document.createElement('canvas');if(c.getContext('webgl2')||c.getContext('webgl'))d.classList.add('gl')}catch(e){}})()`

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
