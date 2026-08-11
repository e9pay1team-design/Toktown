import type { ReactNode } from 'react'
import type { Place } from '../data/places'

/** Shared chrome: avatars, bottom sheets, star ratings, venue color washes. */

const ANIMALS: Record<string, { emoji: string; bg: string }> = {
  cat: { emoji: '🐱', bg: '#f4f0fb' },
  dog: { emoji: '🐶', bg: '#ffeadd' },
  bear: { emoji: '🐻', bg: '#f6e6cf' },
  rabbit: { emoji: '🐰', bg: '#eaf7f4' },
  bird: { emoji: '🐤', bg: '#eaf3fb' },
  you: { emoji: '🙂', bg: '#e9f6ef' },
}

export function Avatar({ animal, sm }: { animal: string; sm?: boolean }) {
  const a = ANIMALS[animal] ?? ANIMALS.you
  return (
    <span className={`avatar${sm ? ' sm' : ''}`} style={{ background: a.bg }} aria-hidden>
      {a.emoji}
    </span>
  )
}

export function Stars({ value }: { value: number }) {
  const full = Math.round(value)
  return (
    <span className="stars" aria-label={`${value}`}>
      {'★'.repeat(full)}
      {'☆'.repeat(Math.max(0, 5 - full))}
    </span>
  )
}

/** Soft wash derived from a venue's roof color, used for hero blocks. */
export function washOf(place: Place): string {
  return `linear-gradient(140deg, ${place.skin.wall}, ${place.skin.roof}55)`
}

export function Sheet({
  title,
  subtitle,
  onClose,
  children,
  footer,
  tall,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  tall?: boolean
}) {
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <section className={`sheet${tall ? ' tall' : ''}`} role="dialog" aria-label={title}>
        <div className="grabber" />
        <header className="sheet-head">
          <div className="grow">
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="close-x" onClick={onClose} aria-label="close">
            ✕
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </section>
    </>
  )
}
