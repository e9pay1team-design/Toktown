import { useState } from 'react'
import { actions } from '../store'
import { t, type Lang } from '../i18n'

/** First-run screen: pick a language, name your resident, enter the town. */
export function Intro({ lang }: { lang: Lang }) {
  const [name, setName] = useState('')

  return (
    <div className="intro">
      <span className="logo" aria-hidden>
        🏘️
      </span>
      <p className="sub">{t('app.tagline', lang)}</p>
      <h1>{t('intro.title', lang)}</h1>
      <p className="body">{t('intro.body', lang)}</p>

      <div className="langpick">
        {(['ko', 'en'] as Lang[]).map((l) => (
          <button key={l} data-on={lang === l} onClick={() => actions.setLang(l)}>
            {l === 'ko' ? '한국어' : 'English'}
          </button>
        ))}
      </div>

      <label className="field">
        <small>{t('intro.name', lang)}</small>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('intro.namePlaceholder', lang)}
          maxLength={12}
        />
      </label>

      <button className="btn primary" onClick={() => actions.startGame(name)}>
        {t('intro.start', lang)} ›
      </button>
    </div>
  )
}
