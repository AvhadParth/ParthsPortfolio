'use client'

import type { RefObject } from 'react'
import { profile } from '@/data/profile'
import { useLightDismissFallback } from './useLightDismissFallback'

/** The only place with information about Parth rather than the work. */
export default function InfoDialog({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  useLightDismissFallback(ref, 'panel')

  return (
    <dialog ref={ref} className="drawer" aria-labelledby="info-title" {...{ closedby: 'any' }}>
      <div className="flex min-h-full flex-col px-6 pt-5 pb-8 md:px-10">
        <div className="flex justify-end">
          <button type="button" className="pill bg-table" onClick={() => ref.current?.close()} autoFocus>
            Close
          </button>
        </div>

        <h1 id="info-title" className="display mt-8 text-[clamp(3rem,9vw,4.75rem)]">
          {profile.name}
        </h1>
        <p className="mt-5 text-xl leading-snug text-pretty">{profile.intro}</p>
        <p className="mt-3 text-muted">{profile.location}</p>

        <div className="mt-10 grid gap-9">
          <section aria-labelledby="info-does">
            <h2 id="info-does" className="text-sm text-muted">
              What I do
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {profile.capabilities.map((c) => (
                <li key={c} className="rounded-full bg-table px-3.5 py-1.5 font-medium">
                  {c}
                </li>
              ))}
            </ul>
          </section>

          {[
            { id: 'info-exp', title: 'Experience', rows: profile.experience },
            { id: 'info-edu', title: 'Education', rows: profile.education },
          ].map((block) => (
            <section key={block.id} aria-labelledby={block.id}>
              <h2 id={block.id} className="text-sm text-muted">
                {block.title}
              </h2>
              <ul className="mt-2">
                {block.rows.map((r) => (
                  <li key={r.role + r.place} className="grid gap-x-4 border-b border-black/10 py-3 sm:grid-cols-[1fr_auto]">
                    <span>
                      <span className="font-medium">{r.role}</span>
                      <span className="block text-muted">{r.place}</span>
                    </span>
                    <span className="text-muted tabular-nums">{r.period}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-12">
          <a className="pill pill-dark" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <a className="pill bg-table" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a className="pill bg-table" href={profile.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a className="pill bg-table" href={profile.resume} download>
            Résumé (PDF)
          </a>
        </div>
      </div>
    </dialog>
  )
}
