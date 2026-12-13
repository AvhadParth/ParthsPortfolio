import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-svh place-content-center gap-6 p-6 text-center">
      <h1 className="display text-[clamp(3rem,10vw,8rem)]">Not on the table.</h1>
      <p className="text-lg text-muted">This page doesn’t exist. The work does.</p>
      <Link href="/" className="pill pill-dark mx-auto">
        Back to the work
      </Link>
    </main>
  )
}
