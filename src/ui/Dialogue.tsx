import { useEffect, useState } from 'react'
import { PLACE_BY_ID } from '../data/places'
import type { Npc } from '../data/npcs'
import { t, type Lang } from '../i18n'
import { Avatar } from './bits'

/** One-line-at-a-time NPC conversation, with a hand-off to their recommendation. */
export function Dialogue({
  npc,
  lang,
  onClose,
  onOpenPlace,
}: {
  npc: Npc
  lang: Lang
  onClose: () => void
  onOpenPlace: (placeId: string) => void
}) {
  const [step, setStep] = useState(0)
  useEffect(() => setStep(0), [npc.id])

  const last = step >= npc.dialogue.length - 1
  const rec = npc.recommends ? PLACE_BY_ID[npc.recommends] : undefined

  return (
    <div className="dialogue" role="dialog" aria-label={npc.name[lang]}>
      <div className="dialogue-head">
        <Avatar animal={npc.skin.ear ?? 'you'} sm />
        <b>{npc.name[lang]}</b>
      </div>
      <p>{npc.dialogue[Math.min(step, npc.dialogue.length - 1)][lang]}</p>
      <div className="dialogue-foot">
        {last ? (
          <>
            {rec && (
              <button className="btn gold" onClick={() => onOpenPlace(rec.id)}>
                {rec.emoji} {rec.name[lang]}
              </button>
            )}
            <button className="btn ghost" onClick={onClose}>
              {t('act.close', lang)}
            </button>
          </>
        ) : (
          <button className="btn primary" onClick={() => setStep((v) => v + 1)}>
            {t('act.next', lang)} ›
          </button>
        )}
      </div>
    </div>
  )
}
