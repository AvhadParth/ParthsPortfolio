import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" data-theme="dark" className="grid min-h-svh place-items-center bg-black px-5 text-center text-paper">
      <div>
        <p className="display text-[30vw] md:text-[18vw]">404</p>
        <p className="mt-4 text-[17px] text-ash">This page doesn&apos;t exist. The work does.</p>
        <Link href="/#work" className="ulink mt-6 inline-block text-[17px]">
          Go to the work
        </Link>
      </div>
    </main>
  )
}
