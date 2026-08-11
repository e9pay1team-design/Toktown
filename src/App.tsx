import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Game, type InteractTarget } from './engine/game'
import { buildWorld } from './engine/world'
import { NPC_BY_ID, type Npc } from './data/npcs'
import { PLACE_BY_ID, type Place } from './data/places'
import type { ShopItem } from './data/shop'
import { actions, formatKrw, getState, useStore } from './store'
import { t } from './i18n'
import { Dock, Hud, Toasts, type Tab, type Toast } from './ui/chrome'
import { PlaceSheet } from './ui/PlaceSheet'
import { RouteSheet } from './ui/RouteSheet'
import { EatsPanel } from './ui/EatsPanel'
import { PlazaPanel } from './ui/PlazaPanel'
import { ShopPanel } from './ui/ShopPanel'
import { MePanel } from './ui/MePanel'
import { Dialogue } from './ui/Dialogue'
import { Intro } from './ui/Intro'

export default function App() {
  const s = useStore()
  const lang = s.lang
  const world = useMemo(() => buildWorld(), [])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game | null>(null)

  const [target, setTarget] = useState<InteractTarget | null>(null)
  const [tab, setTab] = useState<Tab>('town')
  const [place, setPlace] = useState<Place | null>(null)
  const [routePlace, setRoutePlace] = useState<Place | null>(null)
  const [npc, setNpc] = useState<Npc | null>(null)
  const [navPlace, setNavPlace] = useState<Place | null>(null)
  const [navRemaining, setNavRemaining] = useState<number | null>(null)
  const [holding, setHolding] = useState<ShopItem | null>(null)
  const [cursor, setCursor] = useState<{ tx: number; ty: number; ok: boolean } | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [showHint, setShowHint] = useState(true)

  const toastId = useRef(0)
  const toast = useCallback((text: string, tone: Toast['tone'] = 'plain') => {
    const id = ++toastId.current
    setToasts((list) => [...list, { id, text, tone }])
    window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 2600)
  }, [])

  // ---------------------------------------------------------------- engine

  const stopNav = useCallback(() => {
    gameRef.current?.setNav(null)
    setNavPlace(null)
    setNavRemaining(null)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const game = new Game(canvas, world, {
      onInteractChange: setTarget,
      onPlacementChange: setCursor,
      onArrive: (placeId) => {
        const arrived = PLACE_BY_ID[placeId]
        if (!arrived) return
        const l = getState().lang
        toast(`🎉 ${t('nav.arrived', l)}`, 'good')
        game.setNav(null)
        setNavPlace(null)
        setNavRemaining(null)
        setPlace(arrived)
      },
    })
    gameRef.current = game
    game.start()

    const ro = new ResizeObserver(() => game.resize())
    ro.observe(canvas)
    return () => {
      ro.disconnect()
      game.stop()
      gameRef.current = null
    }
  }, [world, toast])

  // Mirror the persisted bits the engine needs to know about.
  useEffect(() => {
    gameRef.current?.setLang(lang)
  }, [lang])
  useEffect(() => {
    gameRef.current?.setPlaced(s.placed)
  }, [s.placed])
  useEffect(() => {
    gameRef.current?.setForcedHour(s.forcedHour)
  }, [s.forcedHour])

  // Poll the remaining route length rather than re-rendering every frame.
  useEffect(() => {
    if (!navPlace) return
    const id = window.setInterval(
      () => setNavRemaining(gameRef.current?.getNavRemaining() ?? null),
      250,
    )
    return () => window.clearInterval(id)
  }, [navPlace])

  useEffect(() => {
    if (!showHint) return
    const id = window.setTimeout(() => setShowHint(false), 6500)
    return () => window.clearTimeout(id)
  }, [showHint])

  // ---------------------------------------------------------------- actions

  const closeAll = useCallback(() => {
    setPlace(null)
    setRoutePlace(null)
    setNpc(null)
    setTab('town')
  }, [])

  const guide = useCallback(
    (p: Place) => {
      gameRef.current?.setNav(p.id)
      setNavPlace(p)
      setNavRemaining(gameRef.current?.getNavRemaining() ?? null)
      closeAll()
    },
    [closeAll],
  )

  const doStamp = useCallback(
    (p: Place) => {
      const res = actions.stamp(p)
      const l = getState().lang
      if (!res.ok) {
        toast(t('toast.alreadyStamped', l), 'bad')
        return
      }
      toast(t('toast.stamp', l, { name: p.name[l], n: res.coins ?? 0 }), 'good')
      if (res.questBonus) {
        window.setTimeout(() => toast(t('toast.questDone', l, { n: 100 }), 'good'), 700)
      }
    },
    [toast],
  )

  const doPay = useCallback(
    (p: Place) => {
      const res = actions.pay(p)
      const l = getState().lang
      if (!res.ok) {
        toast(t('toast.lowBalance', l), 'bad')
        return
      }
      toast(
        t('toast.paid', l, { amount: formatKrw(p.ticketKrw, l), n: res.coins ?? 0 }),
        'good',
      )
      if (res.questBonus) {
        window.setTimeout(() => toast(t('toast.questDone', l, { n: 100 }), 'good'), 700)
      }
    },
    [toast],
  )

  const startPlacing = useCallback(
    (item: ShopItem) => {
      setHolding(item)
      gameRef.current?.setPlacement(item.type, item.blocking)
      setTab('town')
    },
    [],
  )

  const cancelPlacing = useCallback(() => {
    setHolding(null)
    gameRef.current?.setPlacement(null)
    setCursor(null)
  }, [])

  const confirmPlacing = useCallback(() => {
    const item = holding
    const tile = cursor
    const l = getState().lang
    if (!item || !tile) return
    if (!tile.ok) {
      toast(t('shop.blocked', l), 'bad')
      return
    }
    const res = actions.placeItem(item.id, tile.tx, tile.ty)
    if (!res.ok) {
      toast(res.reason === 'coins' ? t('shop.cant', l) : t('shop.blocked', l), 'bad')
      return
    }
    toast(t('shop.placed', l, { name: item.name[l] }), 'good')
    cancelPlacing()
  }, [holding, cursor, toast, cancelPlacing])

  const openTargetPlace = useCallback((placeId: string) => {
    const p = PLACE_BY_ID[placeId]
    if (p) setPlace(p)
  }, [])

  // ---------------------------------------------------------------- action button

  const act = () => {
    if (!target) return
    if (target.kind === 'place') {
      const p = PLACE_BY_ID[target.id]
      if (p) setPlace(p)
    } else if (target.kind === 'board') {
      setTab('plaza')
    } else {
      const n = NPC_BY_ID[target.id]
      if (n) setNpc(n)
    }
  }

  const actionLabel = (() => {
    if (!target) return null
    if (target.kind === 'board') return { emoji: '📌', name: t('plaza.title', lang), verb: t('act.read', lang) }
    if (target.kind === 'npc') {
      const n = NPC_BY_ID[target.id]
      return n ? { emoji: '💬', name: n.name[lang], verb: t('act.talk', lang) } : null
    }
    const p = PLACE_BY_ID[target.id]
    if (!p) return null
    return {
      emoji: p.emoji,
      name: p.name[lang],
      verb: p.kind === 'home' ? t('act.home', lang) : t('act.enter', lang),
    }
  })()

  return (
    <div className="frame">
      <canvas ref={canvasRef} className="world" />

      <Hud lang={lang} navPlace={navPlace} navRemaining={navRemaining} onStopNav={stopNav} />

      {holding ? (
        <div className="placement-bar">
          <span className="em" aria-hidden style={{ fontSize: 22 }}>
            {holding.emoji}
          </span>
          <span className="grow">
            <b>{holding.name[lang]}</b>
            <small>{cursor?.ok ? t('shop.placing', lang) : t('shop.blocked', lang)}</small>
          </span>
          <button className="cancel" onClick={cancelPlacing}>
            {t('act.cancel', lang)}
          </button>
          <button className="go" onClick={confirmPlacing} disabled={!cursor?.ok}>
            🪙 {holding.cost}
          </button>
        </div>
      ) : (
        <div className="action-zone">
          {showHint && !actionLabel && <span className="hint">{t('tip.move', lang)}</span>}
          {actionLabel && (
            <>
              <span className="action-name">{actionLabel.name}</span>
              <button className="action-btn" onClick={act}>
                <span className="em" aria-hidden>
                  {actionLabel.emoji}
                </span>
                {actionLabel.verb}
              </button>
            </>
          )}
        </div>
      )}

      <Dock lang={lang} tab={tab} onTab={(next) => (next === 'town' ? closeAll() : setTab(next))} />

      {tab === 'eats' && <EatsPanel onClose={() => setTab('town')} onPick={setPlace} />}
      {tab === 'plaza' && (
        <PlazaPanel
          onClose={() => setTab('town')}
          onPosted={() => toast(t('toast.posted', lang), 'good')}
          onPickPlace={openTargetPlace}
        />
      )}
      {tab === 'shop' && <ShopPanel onClose={() => setTab('town')} onPick={startPlacing} />}
      {tab === 'me' && (
        <MePanel
          onClose={() => setTab('town')}
          onSimulate={() => doPay(PLACE_BY_ID.gukbap)}
          onReset={() => {
            actions.reset()
            gameRef.current?.goHome()
            stopNav()
            setTab('town')
            toast(t('me.resetDone', lang), 'good')
          }}
        />
      )}

      {place && (
        <PlaceSheet
          place={place}
          onClose={() => setPlace(null)}
          onGuide={() => guide(place)}
          onRoute={() => setRoutePlace(place)}
          onStamp={() => doStamp(place)}
          onPay={() => doPay(place)}
          onTopUp={() => {
            actions.topUp(50000)
            toast(`💳 +${formatKrw(50000, lang)}`, 'good')
          }}
          onOpenEats={() => {
            setPlace(null)
            setTab('eats')
          }}
          onOpenPassport={() => {
            setPlace(null)
            setTab('me')
          }}
        />
      )}

      {routePlace && (
        <RouteSheet
          place={routePlace}
          lang={lang}
          onClose={() => setRoutePlace(null)}
          onGuide={() => guide(routePlace)}
        />
      )}

      {npc && (
        <Dialogue
          npc={npc}
          lang={lang}
          onClose={() => setNpc(null)}
          onOpenPlace={(id) => {
            setNpc(null)
            openTargetPlace(id)
          }}
        />
      )}

      <Toasts items={toasts} />

      {!s.seenIntro && <Intro lang={lang} />}
    </div>
  )
}
