import { useSyncExternalStore } from 'react'
import type { Prop } from './engine/world'
import { PLACE_BY_ID, type Place } from './data/places'
import { SEED_POSTS, type Post } from './data/posts'
import { SHOP_BY_ID } from './data/shop'
import type { Lang } from './i18n'

/**
 * Persisted game state, kept in one plain object and mirrored to localStorage.
 * Components read the whole snapshot — it is small, and the expensive surface
 * (the canvas) lives outside React, so a broad re-render costs nothing.
 */

const KEY = 'toktown:save:v1'
const QUEST_BONUS = 100

export interface Quests {
  stamp: boolean
  post: boolean
  pay: boolean
  claimed: boolean
}

export interface SaveState {
  lang: Lang
  playerName: string
  seenIntro: boolean
  coins: number
  balanceKrw: number
  /** placeId → epoch ms of the visit that earned the stamp. */
  stamps: Record<string, number>
  placed: Prop[]
  posts: Post[]
  liked: string[]
  quests: Quests
  questDay: string
  /** Overrides the wall clock for the day/night demo toggle. */
  forcedHour: number | null
}

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function fresh(): SaveState {
  return {
    lang: 'ko',
    playerName: '',
    seenIntro: false,
    coins: 120,
    balanceKrw: 250000,
    stamps: {},
    placed: [],
    posts: SEED_POSTS,
    liked: [],
    quests: { stamp: false, post: false, pay: false, claimed: false },
    questDay: today(),
    forcedHour: null,
  }
}

function load(): SaveState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const parsed = JSON.parse(raw) as Partial<SaveState>
    const base = fresh()
    const merged: SaveState = { ...base, ...parsed }
    // Daily reset for the to-do list.
    if (merged.questDay !== today()) {
      merged.quests = { stamp: false, post: false, pay: false, claimed: false }
      merged.questDay = today()
    }
    // Seed posts are code, not save data — keep any the player wrote on top.
    merged.posts = [...(parsed.posts ?? []).filter((p) => p.mine), ...SEED_POSTS]
    return merged
  } catch {
    return fresh()
  }
}

let state: SaveState = load()
const listeners = new Set<() => void>()

function persist(): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...state, posts: state.posts.filter((p) => p.mine) }),
    )
  } catch {
    // Private-mode Safari and friends: run in memory rather than crash.
  }
}

function commit(next: Partial<SaveState>): void {
  state = { ...state, ...next }
  persist()
  for (const fn of listeners) fn()
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function snapshot(): SaveState {
  return state
}

export function useStore(): SaveState {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

export function getState(): SaveState {
  return state
}

/** Result of an action, so the caller can raise the right toast. */
export type ActionResult =
  | { ok: true; coins?: number; questBonus?: boolean }
  | { ok: false; reason: 'balance' | 'coins' | 'duplicate' | 'blocked' }

function withQuest(patch: Partial<SaveState>, flag: keyof Omit<Quests, 'claimed'>): Partial<SaveState> {
  const quests: Quests = { ...state.quests, [flag]: true }
  const allDone = quests.stamp && quests.post && quests.pay
  if (allDone && !quests.claimed) {
    quests.claimed = true
    return {
      ...patch,
      quests,
      coins: (patch.coins ?? state.coins) + QUEST_BONUS,
    }
  }
  return { ...patch, quests }
}

/** Did the last quest-tagged action just complete the daily set? */
function justClaimed(before: Quests): boolean {
  return !before.claimed && state.quests.claimed
}

export const actions = {
  setLang(lang: Lang): void {
    commit({ lang })
  },

  startGame(name: string): void {
    commit({ seenIntro: true, playerName: name.trim() })
  },

  setForcedHour(hour: number | null): void {
    commit({ forcedHour: hour })
  },

  /** Collect a venue's stamp. Idempotent — a second visit is a no-op. */
  stamp(place: Place): ActionResult {
    if (state.stamps[place.id]) return { ok: false, reason: 'duplicate' }
    const before = state.quests
    commit(
      withQuest(
        {
          stamps: { ...state.stamps, [place.id]: Date.now() },
          coins: state.coins + place.stampReward,
        },
        'stamp',
      ),
    )
    return { ok: true, coins: place.stampReward, questBonus: justClaimed(before) }
  },

  /**
   * Simulated TokPay payment: money leaves the wallet, town coins come back.
   * This is the bridge between the payment service and the village economy.
   */
  pay(place: Place): ActionResult {
    if (place.ticketKrw <= 0) return { ok: false, reason: 'duplicate' }
    if (state.balanceKrw < place.ticketKrw) return { ok: false, reason: 'balance' }
    const earned = Math.max(5, Math.round((place.ticketKrw * place.cashbackPct) / 1000))
    const before = state.quests
    commit(
      withQuest(
        {
          balanceKrw: state.balanceKrw - place.ticketKrw,
          coins: state.coins + earned,
        },
        'pay',
      ),
    )
    return { ok: true, coins: earned, questBonus: justClaimed(before) }
  },

  topUp(amount: number): void {
    commit({ balanceKrw: state.balanceKrw + amount })
  },

  /** Buy a shop item and drop it on a tile. Cost is charged here. */
  placeItem(itemId: string, tx: number, ty: number): ActionResult {
    const item = SHOP_BY_ID[itemId]
    if (!item) return { ok: false, reason: 'blocked' }
    if (state.coins < item.cost) return { ok: false, reason: 'coins' }
    if (state.placed.some((p) => Math.floor(p.x) === tx && Math.floor(p.y) === ty)) {
      return { ok: false, reason: 'blocked' }
    }
    const prop: Prop = {
      id: `owned-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
      type: item.type,
      x: tx + 0.5,
      y: ty + 0.5,
      blocking: item.blocking,
      v: Math.random(),
      placed: true,
    }
    commit({ coins: state.coins - item.cost, placed: [...state.placed, prop] })
    return { ok: true }
  },

  removeItem(propId: string): void {
    commit({ placed: state.placed.filter((p) => p.id !== propId) })
  },

  addPost(text: string, placeId: string | undefined, name: string): ActionResult {
    const trimmed = text.trim()
    if (!trimmed) return { ok: false, reason: 'blocked' }
    const label = name || (state.lang === 'ko' ? '나' : 'You')
    const post: Post = {
      id: `mine-${Date.now()}`,
      author: { ko: label, en: label },
      animal: 'you',
      when: { ko: '방금 전', en: 'just now' },
      text: { ko: trimmed, en: trimmed },
      likes: 0,
      placeId,
      mine: true,
    }
    const before = state.quests
    commit(withQuest({ posts: [post, ...state.posts] }, 'post'))
    return { ok: true, questBonus: justClaimed(before) }
  },

  toggleLike(postId: string): void {
    const liked = state.liked.includes(postId)
    commit({
      liked: liked ? state.liked.filter((id) => id !== postId) : [...state.liked, postId],
      posts: state.posts.map((p) =>
        p.id === postId ? { ...p, likes: p.likes + (liked ? -1 : 1) } : p,
      ),
    })
  },

  reset(): void {
    state = fresh()
    state.seenIntro = true
    persist()
    for (const fn of listeners) fn()
  },
}

/** Stamp progress across the eateries only — civic buildings do not count. */
export function stampProgress(s: SaveState): { collected: number; total: number } {
  const eateries = Object.values(PLACE_BY_ID).filter((p) => p.kind === 'eatery')
  return {
    collected: eateries.filter((p) => Boolean(s.stamps[p.id])).length,
    total: eateries.length,
  }
}

/**
 * Korean writes amounts with a trailing 원; English gets the ISO code rather
 * than the ₩ glyph, which renders unreliably across font stacks.
 */
export function formatKrw(n: number, lang: Lang): string {
  return lang === 'ko' ? `${n.toLocaleString('ko-KR')}원` : `KRW ${n.toLocaleString('en-US')}`
}
