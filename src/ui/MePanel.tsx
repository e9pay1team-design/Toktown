import { EATERIES } from '../data/places'
import { actions, formatKrw, stampProgress, useStore } from '../store'
import { t, type Lang } from '../i18n'
import { Sheet } from './bits'

/**
 * Passport + wallet. The wallet card is where the TokPay ↔ TokTown exchange rate
 * is made explicit: money out, town coins in.
 */
export function MePanel({
  onClose,
  onSimulate,
  onReset,
}: {
  onClose: () => void
  onSimulate: () => void
  onReset: () => void
}) {
  const s = useStore()
  const lang = s.lang
  const progress = stampProgress(s)

  return (
    <Sheet
      title={t('me.title', lang)}
      subtitle={s.playerName || t('plaza.you', lang)}
      onClose={onClose}
      tall
    >
      <div className="wallet">
        <small>{t('me.wallet', lang)}</small>
        <div className="amount">{formatKrw(s.balanceKrw, lang)}</div>
        <div className="split">
          <div>
            <small>{t('hud.coins', lang)}</small>
            <b>🪙 {s.coins}</b>
          </div>
          <div>
            <small>{t('me.visited', lang)}</small>
            <b>
              {progress.collected} / {progress.total}
            </b>
          </div>
        </div>
      </div>
      <p className="note" style={{ marginTop: 0 }}>
        {t('me.walletNote', lang)}
      </p>
      <button className="btn tok" style={{ marginTop: 10 }} onClick={onSimulate}>
        💳 {t('me.simulate', lang)}
      </button>

      <div className="section-title">
        {t('me.stamps', lang)} · {t('me.stampCount', lang, { n: progress.collected, total: progress.total })}
      </div>
      <div className="stamp-grid">
        {EATERIES.map((p) => {
          const on = Boolean(s.stamps[p.id])
          return (
            <div className="stamp" key={p.id} data-on={on} title={p.name[lang]}>
              <span aria-hidden style={{ filter: on ? 'none' : 'grayscale(1) opacity(0.45)' }}>
                {p.emoji}
              </span>
              <small>{p.name[lang]}</small>
            </div>
          )
        })}
      </div>

      <div className="section-title">{lang === 'ko' ? '설정' : 'Settings'}</div>
      <div className="pref-row">
        <span>{t('me.lang', lang)}</span>
        <div className="seg">
          {(['ko', 'en'] as Lang[]).map((l) => (
            <button key={l} data-on={lang === l} onClick={() => actions.setLang(l)}>
              {l === 'ko' ? '한국어' : 'English'}
            </button>
          ))}
        </div>
      </div>
      <div className="pref-row">
        <span>{lang === 'ko' ? '시간대' : 'Time of day'}</span>
        <div className="seg">
          {(
            [
              [null, lang === 'ko' ? '실시간' : 'Live'],
              [13, '☀️'],
              [19, '🌇'],
              [23, '🌙'],
            ] as [number | null, string][]
          ).map(([hour, label]) => (
            <button
              key={String(hour)}
              data-on={s.forcedHour === hour}
              onClick={() => actions.setForcedHour(hour)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <button className="danger" onClick={onReset}>
        {t('me.reset', lang)}
      </button>
      <div className="spacer" />
    </Sheet>
  )
}
