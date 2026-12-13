import Experience from '@/components/Experience'
import { homeJsonLd, ldJson } from '@/lib/site'

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(homeJsonLd()) }} />
      <Experience />
    </>
  )
}
