import type { MetadataRoute } from 'next'
import { DESCRIPTION } from '@/lib/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Parth Avhad, web designer and developer',
    short_name: 'Parth Avhad',
    description: DESCRIPTION,
    start_url: '/',
    display: 'browser',
    background_color: '#e8e1d4',
    theme_color: '#e8e1d4',
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  }
}
