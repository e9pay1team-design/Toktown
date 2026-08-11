import { CATEGORY_LABEL, type Place } from '../data/places'
import { formatKrw, useStore } from '../store'
import { t, type Lang } from '../i18n'
import { Avatar, Sheet, Stars, washOf } from './bits'

/**
 * Venue detail. This is where the village and the real world meet: the building
 * you just walked into, its actual listing data, the TokPay perk, and the two
 * ways to get there (in-town trail, or real-world directions).
 */
export function PlaceSheet({
  place,
  onClose,
  onGuide,
  onRoute,
  onStamp,
  onPay,
  onTopUp,
  onOpenEats,
  onOpenPassport,
}: {
  place: Place
  onClose: () => void
  onGuide: () => void
  onRoute: () => void
  onStamp: () => void
  onPay: () => void
  onTopUp: () => void
  onOpenEats: () => void
  onOpenPassport: () => void
}) {
  const s = useStore()
  const lang: Lang = s.lang
  const stamped = Boolean(s.stamps[place.id])
  const isEatery = place.kind === 'eatery'

  const footer = (() => {
    if (place.id === 'bank') {
      return (
        <button className="btn tok" onClick={onTopUp}>
          💳 {lang === 'ko' ? '5만원 충전하기' : 'Top up KRW 50,000'}
        </button>
      )
    }
    if (place.id === 'center') {
      return (
        <button className="btn primary" onClick={onOpenEats}>
          🍜 {t('eats.title', lang)}
        </button>
      )
    }
    if (place.kind === 'home') {
      return (
        <button className="btn primary" onClick={onOpenPassport}>
          📔 {t('me.title', lang)}
        </button>
      )
    }
    return (
      <>
        {isEatery && (
          <button className="btn primary" onClick={onStamp} disabled={stamped}>
            {stamped ? `✓ ${t('place.stamped', lang)}` : `🔖 ${t('place.stamp', lang)}`}
          </button>
        )}
        <button className="btn tok" onClick={onPay}>
          💳 {t('place.pay', lang)}
        </button>
      </>
    )
  })()

  return (
    <Sheet
      title={`${place.emoji} ${place.name[lang]}`}
      subtitle={`${CATEGORY_LABEL[place.category][lang]} · ${place.neighborhood[lang]}`}
      onClose={onClose}
      footer={footer}
      tall
    >
      <div className="hero" style={{ background: washOf(place) }}>
        <span aria-hidden>{place.emoji}</span>
        {stamped && <span className="stamped">✓ {t('place.stamped', lang)}</span>}
      </div>

      <div className="meta-row">
        <span className="rating">
          <Stars value={place.rating} /> {place.rating.toFixed(1)}
        </span>
        <span>· {place.reviewCount.toLocaleString('ko-KR')}</span>
        <span>· {place.priceText[lang]}</span>
        {place.walkMin > 0 && <span>· {t('place.walk', lang, { n: place.walkMin })}</span>}
      </div>

      <div className="tags">
        {place.tags.map((tag) => (
          <span className="tag" key={tag.en}>
            {tag[lang]}
          </span>
        ))}
      </div>

      {place.kind !== 'home' && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button className="btn gold" onClick={onGuide}>
            🧭 {t('place.guideHere', lang)}
          </button>
          {isEatery && (
            <button className="btn ghost" onClick={onRoute}>
              📍 {t('place.route', lang)}
            </button>
          )}
        </div>
      )}

      {place.benefit ? (
        <div className="perk">
          <span className="em" aria-hidden>
            🎁
          </span>
          <div>
            <b>{t('place.benefit', lang)}</b>
            <span>{place.benefit[lang]}</span>
          </div>
        </div>
      ) : (
        <div className="perk" style={{ background: 'var(--paper-2)', borderColor: 'var(--paper-3)' }}>
          <span className="em" aria-hidden>
            🤝
          </span>
          <div>
            <b>{t('place.benefit', lang)}</b>
            <span style={{ color: 'var(--ink-soft)' }}>{t('place.noBenefit', lang)}</span>
          </div>
        </div>
      )}

      <dl className="info-list">
        <div>
          <dt>{t('place.signature', lang)}</dt>
          <dd>{place.signature[lang]}</dd>
        </div>
        <div>
          <dt>{t('place.hours', lang)}</dt>
          <dd>{place.hours[lang]}</dd>
        </div>
        <div>
          <dt>{lang === 'ko' ? '주소' : 'Address'}</dt>
          <dd>{place.address[lang]}</dd>
        </div>
        {place.ticketKrw > 0 && (
          <div>
            <dt>{lang === 'ko' ? '예상 결제' : 'Est. bill'}</dt>
            <dd>
              {formatKrw(place.ticketKrw, lang)}
              <span style={{ color: 'var(--ink-faint)', fontWeight: 700 }}>
                {' '}
                · +{Math.max(5, Math.round((place.ticketKrw * place.cashbackPct) / 1000))}{' '}
                {t('hud.coins', lang)}
              </span>
            </dd>
          </div>
        )}
      </dl>

      {place.reviews.length > 0 && (
        <>
          <div className="section-title">{t('place.reviews', lang)}</div>
          {place.reviews.map((r) => (
            <div className="review" key={r.author.en}>
              <Avatar animal={r.animal} />
              <div>
                <b>{r.author[lang]}</b>
                <Stars value={r.rating} />
                <p>{r.text[lang]}</p>
              </div>
            </div>
          ))}
        </>
      )}
      <div className="spacer" />
    </Sheet>
  )
}
