import Image from 'next/image'
import { hostOf, type Project } from '@/data/projects'
import ProjectVideo from './ProjectVideo'

type Props = {
  project: Project
  active?: boolean
  className?: string
  /** Show the screen recording, or just the poster (cheaper, for decoration). */
  live?: boolean
  priority?: boolean
  /** Rendered width hint for the poster when `live` is false. */
  sizes?: string
}

/** A slim browser frame around a project's recording. */
export default function BrowserWindow({ project, active = false, className = '', live = true, priority, sizes = '25vw' }: Props) {
  return (
    <div className={`bw ${className}`} data-active={active}>
      <div className="bw-bar" aria-hidden>
        <span className="size-2 shrink-0 rounded-full bg-lime" />
        <span className="truncate">{hostOf(project.url)}</span>
      </div>
      <div className="bw-screen" data-screen>
        {live ? (
          <ProjectVideo project={project} priority={priority} />
        ) : project.media.poster ? (
          <Image src={project.media.poster} alt="" fill sizes={sizes} priority={priority} />
        ) : null}
      </div>
    </div>
  )
}
