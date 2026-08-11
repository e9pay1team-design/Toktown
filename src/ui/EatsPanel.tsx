import { useMemo, useState } from 'react'
import { CATEGORY_LABEL, EATERIES, type Place } from '../data/places'
import { useStore } from '../store'
import { t } from '../i18n'
import { Sheet, Stars } from './bits'

type Sort = 'near' | 'rating' | 'todo'

/** The list view over the same venues the town buildings represent. */
export function EatsPanel({
  onClose,
  onPick,
}: {
  onClose: () => void
  onPick: (place: Place) => void
}) {
  const s = useStore()
  const lang = s.lang
  const [sort, setSort] = useState<Sort>('near')

  const list = useMemo(() => {
    const arr = [...EATERIES]
    if (sort === 'near') arr.sort((a, b) => a.distanceM - b.distanceM)
    if (sort === 'rating') arr.sort((a, b) => b.rating - a.rating)
    if (sort === 'todo') {
      return arr.filter((p) => !s.stamps[p.id]).sort((a, b) => a.distanceM - b.distanceM)
    }
    return arr
  }, [sort, s.stamps])

  return (
    <Sheet
      title={t('eats.title', lang)}
      subtitle={t('eats.subtitle', lang)}
      onClose={onClose}
      tall
    >
      <div className="filter-row">
        {(
          [
            ['near', t('eats.sortNear', lang)],
            ['rating', t('eats.sortRating', lang)],
            ['todo', t('eats.sortStamp', lang)],
          ] as const
        ).map(([key, label]) => (
          <button key={key} data-on={sort === key} onClick={() => setSort(key)}>
            {label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="empty">{t('eats.empty', lang)}</p>
      ) : (
        <div className="card-list">
          {list.map((p) => (
            <button className="place-card" key={p.id} onClick={() => onPick(p)}>
              <span
                className="thumb"
                style={{ background: `linear-gradient(140deg, ${p.skin.wall}, ${p.skin.roof}66)` }}
                aria-hidden
              >
                {p.emoji}
              </span>
              <span className="grow">
                <b>
                  {p.name[lang]}
                  {s.stamps[p.id] && (
                    <span className="dot-stamp" aria-label="stamped">
                      ✅
                    </span>
                  )}
                </b>
                <small>
                  {CATEGORY_LABEL[p.category][lang]} · {p.neighborhood[lang]} · {p.priceText[lang]}
                </small>
                <small style={{ color: p.benefit ? 'var(--tok)' : 'var(--ink-faint)' }}>
                  {p.benefit ? `🎁 ${p.benefit[lang]}` : t('place.noBenefit', lang)}
                </small>
              </span>
              <span className="right">
                <span className="rating">
                  <Stars value={p.rating} />
                </span>
                <br />
                {p.rating.toFixed(1)}
                <br />
                {t('place.walk', lang, { n: p.walkMin })}
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="spacer" />
    </Sheet>
  )
}
