import type { Place } from '../data/places'
import { t, type Lang } from '../i18n'
import { Sheet } from './bits'

/**
 * Real-world directions. There is no map API wired into the prototype, so this
 * shows a stylized route card plus the transit legs authored per venue — enough
 * to judge whether "길찾기" belongs in the same app as the village.
 */
export function RouteSheet({
  place,
  lang,
  onClose,
  onGuide,
}: {
  place: Place
  lang: Lang
  onClose: () => void
  onGuide: () => void
}) {
  return (
    <Sheet
      title={t('nav.title', lang)}
      subtitle={`${t('nav.fromHere', lang)} → ${place.name[lang]}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onGuide}>
            🧭 {t('place.guideHere', lang)}
          </button>
          <button className="btn primary" onClick={onClose}>
            {t('act.confirm', lang)}
          </button>
        </>
      }
    >
      <div className="route-map">
        <svg viewBox="0 0 300 128" preserveAspectRatio="none" aria-hidden>
          <path
            d="M32 100 C 90 100, 80 44, 150 44 S 220 78, 268 30"
            fill="none"
            stroke="#ffffff"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M32 100 C 90 100, 80 44, 150 44 S 220 78, 268 30"
            fill="none"
            stroke="#4fb08a"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="9 7"
          />
        </svg>
        <span className="pin" style={{ left: '10.6%', top: '82%' }}>
          🧍
        </span>
        <span className="pin" style={{ left: '89.3%', top: '27%' }}>
          📍
        </span>
      </div>

      <div className="meta-row">
        <span>🚶 {t('place.walk', lang, { n: place.walkMin })}</span>
        <span>· {place.distanceM.toLocaleString('ko-KR')}m</span>
        <span>· {place.neighborhood[lang]}</span>
      </div>

      <div className="section-title">{t('nav.realRoute', lang)}</div>
      <div className="leg">
        <span className="em" aria-hidden>
          🧍
        </span>
        <div>
          <b>{lang === 'ko' ? '현재 위치 · 톡타운 광장' : 'You are here · TokTown Plaza'}</b>
          <small>{lang === 'ko' ? '출발' : 'Start'}</small>
        </div>
      </div>
      {place.route.map((leg, i) => (
        <div className="leg" key={i}>
          <span className="em" aria-hidden>
            {leg.icon}
          </span>
          <div>
            <b>{leg.text[lang]}</b>
            <small>{leg.sub[lang]}</small>
          </div>
        </div>
      ))}
      <div className="leg">
        <span className="em" aria-hidden>
          {place.emoji}
        </span>
        <div>
          <b>{place.name[lang]}</b>
          <small>{place.address[lang]}</small>
        </div>
      </div>

      <p className="note">{t('nav.mapNote', lang)}</p>
      <div className="spacer" />
    </Sheet>
  )
}
