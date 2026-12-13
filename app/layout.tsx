import type { Metadata, Viewport } from 'next'
import { Geist, Space_Grotesk } from 'next/font/google'
import Cursor from '@/components/ui/Cursor'
import Nav from '@/components/navigation/Nav'
import ProjectTransition from '@/components/animations/ProjectTransition'
import SmoothScroll from '@/components/animations/SmoothScroll'
import './globals.css'

const space = Space_Grotesk({
  variable: '--font-space',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
})

const geist = Geist({
  variable: '--font-geist',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
})

const SITE = 'https://parths-portfolio.vercel.app'
const DESCRIPTION =
  'Parth Avhad builds websites and e-commerce experiences in Mumbai. Selected work: The Watch Scanner, Libre, Shiorra, Infinity Services, Yobo, ŚASVA and more.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'Parth Avhad: I build things that make you look twice',
    template: '%s | Parth Avhad',
  },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: SITE,
    siteName: 'Parth Avhad',
    title: 'Parth Avhad: I build things that make you look twice',
    description: DESCRIPTION,
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Parth Avhad portfolio' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Parth Avhad: I build things that make you look twice',
    description: DESCRIPTION,
    images: ['/og-image.jpg'],
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark light',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${space.variable} ${geist.variable}`}>
      <body>
        <SmoothScroll>
          <ProjectTransition>
            <Nav />
            {children}
            <Cursor />
          </ProjectTransition>
        </SmoothScroll>
      </body>
    </html>
  )
}
