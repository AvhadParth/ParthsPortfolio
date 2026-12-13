'use client'

import { useId, useState } from 'react'
import { profile } from '@/data/profile'
import LocalTime from './LocalTime'

/*
 * The closing section is built to start a conversation: two quick choices
 * turn into a ready-to-send email, so writing to Parth takes one tap.
 */

const SELLS = [
  { label: 'Fashion', phrase: 'a fashion' },
  { label: 'Food & drink', phrase: 'a food and drink' },
  { label: 'Beauty', phrase: 'a beauty' },
  { label: 'Wellness', phrase: 'a wellness' },
  { label: 'Home', phrase: 'a home' },
  { label: 'Something else', phrase: '' },
]

const NEEDS = [
  { label: 'Online store', phrase: 'online store', a: 'an' },
  { label: 'Brand website', phrase: 'brand website', a: 'a' },
  { label: 'Landing page', phrase: 'landing page', a: 'a' },
  { label: 'Not sure yet', phrase: 'website', a: 'a' },
]

export default function Contact() {
  const id = useId()
  const [sell, setSell] = useState<number | null>(null)
  const [need, setNeed] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)

  // e.g. "a fashion brand", "my brand"
  const kind = sell == null ? '' : SELLS[sell].phrase
  const brand = kind ? `${kind} brand` : 'my brand'
  const what = need == null ? NEEDS[3] : NEEDS[need]
  const picked = sell != null || need != null
  const subject = `A new ${what.phrase} for ${brand}`
  const body = [
    'Hi Parth,',
    '',
    `I’m looking for ${what.a} ${what.phrase} for ${brand}.`,
    '',
    'What we sell:',
    'Our website now (if any):',
    'When we’d like to launch:',
    '',
  ].join('\n')
  const href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  const cta = picked
    ? `Email me about ${kind || 'your'} ${what.phrase}`
    : 'Email me about your website'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <h2 id="contact-title" className="display text-[clamp(3rem,6.4vw,6.2rem)] text-balance">
            Got something to sell? <em>Let’s build yours.</em>
          </h2>
          <p className="mt-6 max-w-[44ch] text-lg leading-snug text-sand/80">
            I’ve built online stores and brand sites for businesses selling in India, the UAE and the US, in Next.js,
            Shopify and Astro. Tell me about yours and I’ll write back myself.
          </p>

          <form className="mt-10 space-y-6" onSubmit={(e) => e.preventDefault()}>
            <fieldset>
              <legend className="mb-3 text-sm text-sand/65">What do you sell?</legend>
              <div className="flex flex-wrap gap-2">
                {SELLS.map((o, i) => (
                  <label key={o.label} className="chip">
                    <input
                      type="radio"
                      name={`${id}-sell`}
                      checked={sell === i}
                      onChange={() => setSell(i)}
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-3 text-sm text-sand/65">What do you need?</legend>
              <div className="flex flex-wrap gap-2">
                {NEEDS.map((o, i) => (
                  <label key={o.label} className="chip">
                    <input
                      type="radio"
                      name={`${id}-need`}
                      checked={need === i}
                      onChange={() => setNeed(i)}
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a href={href} className="pill pill-orange h-14 px-7 text-lg [--pill-fill-fg:var(--color-ink)] [--pill-fill:var(--color-sand)]">
                {cta}
              </a>
              <button type="button" className="pill pill-ghost h-14 px-6 text-base text-sand" onClick={copy}>
                {copied ? 'Copied' : 'Copy email'}
              </button>
              <span className="sr-only-live" aria-live="polite">
                {copied ? `${profile.email} copied` : ''}
              </span>
            </div>
          </form>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sand/80">
            <li>
              <a className="foot-link" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a className="foot-link" href={profile.github} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <a className="foot-link" href={profile.resume} target="_blank" rel="noopener">
                Résumé (PDF)
              </a>
            </li>
            <li className="text-sand/60">{profile.email}</li>
          </ul>
        </div>

        {/* the email they are about to send, rewriting itself as they choose */}
        <figure className="draft max-lg:hidden" aria-label="Preview of your email">
          <div className="draft-bar" aria-hidden="true">
            <span />
            <span />
            <span />
            <p>New message</p>
          </div>
          <dl className="draft-head">
            <div>
              <dt>To</dt>
              <dd>
                {profile.name} &lt;{profile.email}&gt;
              </dd>
            </div>
            <div>
              <dt>Subject</dt>
              <dd key={subject} className="now-title font-medium">
                {subject}
              </dd>
            </div>
          </dl>
          <div className="draft-body">
            <p>Hi Parth,</p>
            <p key={body} className="now-title">
              I’m looking for {what.a} <mark>{what.phrase}</mark> for {kind ? <mark>{brand}</mark> : brand}.
            </p>
            <p className="text-ink/45">
              What we sell:
              <br />
              Our website now (if any):
              <br />
              When we’d like to launch:
              <span className="caret" aria-hidden="true" />
            </p>
          </div>
        </figure>
      </div>

      <div className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-sand/15 py-6 text-sm text-sand/65 md:mt-28">
        <p>
          © {new Date().getFullYear()} {profile.name}
        </p>
        <p>
          <LocalTime prefix="Mumbai, " />
        </p>
        <a href="#top" className="foot-link">
          Back to the top
        </a>
      </div>
    </div>
  )
}
