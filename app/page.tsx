import Intro from '@/components/animations/Intro'
import Hero from '@/components/hero/Hero'
import Playground from '@/components/projects/Playground'
import Lab from '@/components/experiments/Lab'
import About from '@/components/about/About'
import Contact from '@/components/contact/Contact'

export default function Home() {
  return (
    <>
      <Intro />
      <main id="main">
        <Hero />
        <Playground />
        <Lab />
        <About />
      </main>
      <Contact />
    </>
  )
}
