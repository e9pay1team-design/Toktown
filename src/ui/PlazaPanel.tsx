import { useState } from 'react'
import { EATERIES, PLACE_BY_ID } from '../data/places'
import { NPCS } from '../data/npcs'
import { actions, useStore } from '../store'
import { t } from '../i18n'
import { Avatar, Sheet } from './bits'

/**
 * The plaza board: the community layer. Posts can tag a venue, which is what
 * ties neighborhood chatter back to the map and the town buildings.
 */
export function PlazaPanel({
  onClose,
  onPosted,
  onPickPlace,
}: {
  onClose: () => void
  onPosted: () => void
  onPickPlace: (placeId: string) => void
}) {
  const s = useStore()
  const lang = s.lang
  const [text, setText] = useState('')
  const [tag, setTag] = useState('')

  const submit = () => {
    const res = actions.addPost(text, tag || undefined, s.playerName)
    if (res.ok) {
      setText('')
      setTag('')
      onPosted()
    }
  }

  return (
    <Sheet title={t('plaza.title', lang)} subtitle={t('plaza.subtitle', lang)} onClose={onClose} tall>
      <div className="section-title">{t('plaza.residents', lang)}</div>
      <div className="residents">
        {NPCS.map((n) => (
          <span className="resident" key={n.id}>
            <Avatar animal={n.skin.ear ?? 'you'} />
            <small>{n.name[lang]}</small>
          </span>
        ))}
        <span className="resident">
          <Avatar animal="you" />
          <small>{s.playerName || t('plaza.you', lang)}</small>
        </span>
      </div>

      <div className="composer">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('plaza.placeholder', lang)}
          maxLength={280}
        />
        <div className="composer-foot">
          <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label={t('plaza.attach', lang)}>
            <option value="">🏷 {t('plaza.none', lang)}</option>
            {EATERIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.emoji} {p.name[lang]}
              </option>
            ))}
          </select>
          <button className="btn primary" onClick={submit} disabled={!text.trim()}>
            {t('plaza.post', lang)}
          </button>
        </div>
      </div>

      {s.posts.map((post) => {
        const place = post.placeId ? PLACE_BY_ID[post.placeId] : undefined
        const liked = s.liked.includes(post.id)
        return (
          <article className="post" key={post.id}>
            <div className="post-head">
              <Avatar animal={post.animal} sm />
              <b>{post.author[lang]}</b>
              <time>{post.when[lang]}</time>
            </div>
            <p>{post.text[lang]}</p>
            {place && (
              <button className="post-tag" onClick={() => onPickPlace(place.id)}>
                {place.emoji} {place.name[lang]} ›
              </button>
            )}
            <div className="post-foot">
              <button
                className="like"
                data-on={liked}
                onClick={() => actions.toggleLike(post.id)}
                aria-pressed={liked}
              >
                {liked ? '❤️' : '🤍'} {post.likes}
              </button>
            </div>
          </article>
        )
      })}
      <div className="spacer" />
    </Sheet>
  )
}
