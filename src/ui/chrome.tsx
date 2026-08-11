import { EATERIES, type Place } from '../data/places'
import { actions, stampProgress, useStore, type SaveState } from '../store'
import { t, type Lang } from '../i18n'

/** Persistent chrome: the top HUD, the bottom dock, and the toast stack. */

export type Tab = 'town' | 'eats' | 'plaza' | 'shop' | 'me'

function clockOf(s: SaveState): { label: string; emoji: string } {
  const now = new Date()
  const h = s.forcedHour ?? now.getHours()
  const m = s.forcedHour === null ? now.getMinutes() : 0
  const emoji = h >= 20 || h < 5 ? '🌙' : h >= 18 ? '🌇' : h < 7 ? '🌄' : '☀️'
  return { label: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, emoji }
}

export function Hud({
  lang,
  navPlace,
  navRemaining,
  onStopNav,
}: {
  lang: Lang
  navPlace: Place | null
  navRemaining: number | null
  onStopNav: () => void
}) {
  const s = useStore()
  const clock = clockOf(s)
  const quests = [
    ['stamp', t('quest.stamp', lang), s.quests.stamp],
    ['post', t('quest.post', lang), s.quests.post],
    ['pay', t('quest.pay', lang), s.quests.pay],
  ] as const
  const allDone = s.quests.stamp && s.quests.post && s.quests.pay

  return (
    <div className="hud safe-top">
      <div className="hud-row">
        <div className="town-plate">
          <b>🏘️ {t('app.name', lang)}</b>
          <span>
            {clock.emoji} {clock.label} · {t('hud.weather.sunny', lang)}
          </span>
        </div>
        <div className="hud-stack">
          <div className="lang-toggle">
            {(['ko', 'en'] as Lang[]).map((l) => (
              <button key={l} data-on={lang === l} onClick={() => actions.setLang(l)}>
                {l === 'ko' ? 'KO' : 'EN'}
              </button>
            ))}
          </div>
          <span className="chip coins">
            <span className="em" aria-hidden>
              🪙
            </span>
            {s.coins}
          </span>
          <span className="chip balance">
            <span className="em" aria-hidden>
              💳
            </span>
            {Math.round(s.balanceKrw / 1000).toLocaleString('ko-KR')}k
          </span>
        </div>
      </div>

      {navPlace && (
        <div className="nav-banner">
          <span aria-hidden>🧭</span>
          <span className="grow">
            <b>
              {t('nav.guiding', lang)} · {navPlace.name[lang]}
            </b>
            <span>
              {navRemaining === null
                ? ''
                : navRemaining <= 1
                  ? t('nav.arrived', lang)
                  : t('nav.tilesLeft', lang, { n: navRemaining })}
            </span>
          </span>
          <button onClick={onStopNav}>{t('nav.stop', lang)}</button>
        </div>
      )}

      <div className="quests">
        <h4>{t('quest.title', lang)}</h4>
        <ul>
          {allDone ? (
            <li data-done="true">
              <span className="tick">✓</span>
              {t('quest.done', lang)}
            </li>
          ) : (
            quests.map(([key, label, done]) => (
              <li key={key} data-done={done}>
                <span className="tick">{done ? '✓' : ''}</span>
                {label}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}

export function Dock({
  lang,
  tab,
  onTab,
}: {
  lang: Lang
  tab: Tab
  onTab: (tab: Tab) => void
}) {
  const s = useStore()
  const todo = EATERIES.length - stampProgress(s).collected

  const items: [Tab, string, string, number][] = [
    ['town', '🏘️', t('dock.town', lang), 0],
    ['eats', '🍜', t('dock.eats', lang), todo],
    ['plaza', '💬', t('dock.plaza', lang), 0],
    ['shop', '🛒', t('dock.bag', lang), 0],
    ['me', '📔', t('dock.me', lang), 0],
  ]

  return (
    <nav className="dock">
      {items.map(([key, emoji, label, badge]) => (
        <button key={key} data-on={tab === key} onClick={() => onTab(key)}>
          <span className="em" aria-hidden>
            {emoji}
          </span>
          {label}
          {badge > 0 && <span className="badge">{badge}</span>}
        </button>
      ))}
    </nav>
  )
}

export interface Toast {
  id: number
  text: string
  tone: 'good' | 'bad' | 'plain'
}

export function Toasts({ items }: { items: Toast[] }) {
  return (
    <div className="toasts" aria-live="polite">
      {items.map((toast) => (
        <div key={toast.id} className={`toast ${toast.tone}`}>
          {toast.text}
        </div>
      ))}
    </div>
  )
}
