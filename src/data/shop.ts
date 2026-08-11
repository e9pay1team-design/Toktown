import type { PropType } from '../engine/world'
import type { L } from '../i18n'

/**
 * The coin sink. Paying with TokPay earns town coins; coins buy decorations you
 * place in the town yourself. That loop is the whole reason the village and the
 * payment service belong in one app.
 */
export interface ShopItem {
  id: string
  type: PropType
  name: L
  emoji: string
  cost: number
  blocking: boolean
  note: L
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'flower',
    type: 'flower',
    name: { ko: '꽃 한 포기', en: 'Flower patch' },
    emoji: '🌸',
    cost: 30,
    blocking: false,
    note: { ko: '어디든 놓을 수 있어요', en: 'Fits just about anywhere' },
  },
  {
    id: 'rock',
    type: 'rock',
    name: { ko: '동그란 바위', en: 'Round rock' },
    emoji: '🪨',
    cost: 45,
    blocking: true,
    note: { ko: '바닷가에 어울려요', en: 'Suits the shoreline' },
  },
  {
    id: 'bush',
    type: 'bush',
    name: { ko: '작은 관목', en: 'Small shrub' },
    emoji: '🌿',
    cost: 70,
    blocking: true,
    note: { ko: '울타리 대신 쓰기 좋아요', en: 'Works as a soft fence' },
  },
  {
    id: 'balloon',
    type: 'balloon',
    name: { ko: '풍선', en: 'Balloon' },
    emoji: '🎈',
    cost: 80,
    blocking: false,
    note: { ko: '축제 분위기', en: 'Instant festival mood' },
  },
  {
    id: 'planter',
    type: 'planter',
    name: { ko: '화단', en: 'Planter box' },
    emoji: '🪴',
    cost: 110,
    blocking: false,
    note: { ko: '길가에 두면 예뻐요', en: 'Pretty along a walkway' },
  },
  {
    id: 'tree',
    type: 'tree',
    name: { ko: '과일나무', en: 'Fruit tree' },
    emoji: '🌳',
    cost: 140,
    blocking: true,
    note: { ko: '마을의 기본', en: 'A town classic' },
  },
  {
    id: 'pine',
    type: 'pine',
    name: { ko: '침엽수', en: 'Pine tree' },
    emoji: '🌲',
    cost: 140,
    blocking: true,
    note: { ko: '겨울 분위기', en: 'Winter feeling' },
  },
  {
    id: 'lantern',
    type: 'lantern',
    name: { ko: '등불', en: 'Lantern' },
    emoji: '🏮',
    cost: 190,
    blocking: true,
    note: { ko: '밤에 빛나요', en: 'Glows after dark' },
  },
  {
    id: 'bench',
    type: 'bench',
    name: { ko: '나무 벤치', en: 'Wooden bench' },
    emoji: '🪑',
    cost: 220,
    blocking: true,
    note: { ko: '주민들이 쉬어가요', en: 'Neighbors will rest here' },
  },
  {
    id: 'lamp',
    type: 'lamp',
    name: { ko: '가로등', en: 'Street lamp' },
    emoji: '💡',
    cost: 260,
    blocking: false,
    note: { ko: '밤길을 밝혀줘요', en: 'Lights the way at night' },
  },
]

export const SHOP_BY_ID: Record<string, ShopItem> = Object.fromEntries(
  SHOP_ITEMS.map((i) => [i.id, i]),
)
