import type { L } from '../i18n'

/**
 * Every building in the town maps 1:1 to a "place" record. Eateries carry the
 * kind of payload a real listing would (rating, hours, signature dish, TokPay
 * perk); civic buildings and the player's home reuse the same shape so the
 * renderer and the interaction code only ever deal with one type.
 *
 * Venue names are fictional. Neighborhoods are real Seoul districts so the
 * distances and the "walk N minutes" copy read plausibly, but nothing here
 * describes an actual business.
 */

export type PlaceKind = 'eatery' | 'civic' | 'home'

export type PlaceCategory =
  | 'korean'
  | 'cafe'
  | 'snack'
  | 'sushi'
  | 'vietnamese'
  | 'grill'
  | 'market'
  | 'bank'
  | 'info'
  | 'home'

export interface Review {
  author: L
  animal: string
  rating: number
  text: L
}

/** Wall / roof / accent — the three colors a building is drawn from. */
export interface BuildingSkin {
  wall: string
  wallShade: string
  roof: string
  roofShade: string
  accent: string
}

export interface Place {
  id: string
  kind: PlaceKind
  category: PlaceCategory
  name: L
  emoji: string
  /** Real-world neighborhood the venue sits in. */
  neighborhood: L
  address: L
  rating: number
  reviewCount: number
  priceText: L
  hours: L
  signature: L
  tags: L[]
  /** TokPay partnership perk, or null when there is no deal yet. */
  benefit: L | null
  cashbackPct: number
  /** Simulated bill for the "pay with TokPay" demo, in KRW. */
  ticketKrw: number
  distanceM: number
  walkMin: number
  stampReward: number
  reviews: Review[]
  /** Footprint on the tile grid: top-left corner plus size in tiles. */
  bx: number
  by: number
  bw: number
  bh: number
  skin: BuildingSkin
  /** Transit legs for the mock "real directions" card. */
  route: { icon: string; text: L; sub: L }[]
}

const skins = {
  coral: { wall: '#fff3e4', wallShade: '#f2dcc4', roof: '#ef7f6d', roofShade: '#d2604f', accent: '#c2503f' },
  teal: { wall: '#eefaf4', wallShade: '#d5eae1', roof: '#4fb9a8', roofShade: '#369486', accent: '#2b7d70' },
  mustard: { wall: '#fff6e0', wallShade: '#f0e3c2', roof: '#f0b455', roofShade: '#cf9137', accent: '#a9722a' },
  lavender: { wall: '#f6f2ff', wallShade: '#e2daf5', roof: '#a596e0', roofShade: '#8375c4', accent: '#6a5cab' },
  sky: { wall: '#eef7ff', wallShade: '#d7e7f6', roof: '#63aee0', roofShade: '#4489bb', accent: '#356f9c' },
  rose: { wall: '#fff0f4', wallShade: '#f4d9e1', roof: '#e87c9b', roofShade: '#c65a79', accent: '#a84660' },
  moss: { wall: '#f4fae8', wallShade: '#e0ebcc', roof: '#7fb350', roofShade: '#5f9037', accent: '#4c762b' },
  brick: { wall: '#fbeee7', wallShade: '#ecd9cd', roof: '#c1705a', roofShade: '#a05744', accent: '#834536' },
} satisfies Record<string, BuildingSkin>

export const PLACES: Place[] = [
  {
    id: 'home',
    kind: 'home',
    category: 'home',
    name: { ko: '우리집', en: 'My Home' },
    emoji: '🏠',
    neighborhood: { ko: '톡타운', en: 'TokTown' },
    address: { ko: '톡타운 1번지', en: '1 TokTown Lane' },
    rating: 5,
    reviewCount: 1,
    priceText: { ko: '무료', en: 'Free' },
    hours: { ko: '언제나', en: 'Always open' },
    signature: { ko: '낮잠', en: 'A nap' },
    tags: [{ ko: '내 공간', en: 'Your space' }],
    benefit: null,
    cashbackPct: 0,
    ticketKrw: 0,
    distanceM: 0,
    walkMin: 0,
    stampReward: 0,
    reviews: [],
    bx: 12,
    by: 8,
    bw: 3,
    bh: 3,
    skin: skins.sky,
    route: [],
  },
  {
    id: 'market',
    kind: 'civic',
    category: 'market',
    name: { ko: '초록마켓', en: 'Green Market' },
    emoji: '🧺',
    neighborhood: { ko: '톡타운', en: 'TokTown' },
    address: { ko: '톡타운 광장 북쪽', en: 'North of the plaza' },
    rating: 4.2,
    reviewCount: 88,
    priceText: { ko: '저렴한 편', en: 'Budget' },
    hours: { ko: '매일 08:00 - 23:00', en: 'Daily 08:00 - 23:00' },
    signature: { ko: '제철 과일 바구니', en: 'Seasonal fruit basket' },
    tags: [
      { ko: '장보기', en: 'Groceries' },
      { ko: '생활용품', en: 'Household' },
    ],
    benefit: { ko: '톡페이 결제 시 3% 적립', en: '3% back with TokPay' },
    cashbackPct: 3,
    ticketKrw: 12000,
    distanceM: 120,
    walkMin: 2,
    stampReward: 0,
    reviews: [],
    bx: 21,
    by: 8,
    bw: 3,
    bh: 3,
    skin: skins.moss,
    route: [],
  },
  {
    id: 'bank',
    kind: 'civic',
    category: 'bank',
    name: { ko: '톡페이 뱅크', en: 'TokPay Bank' },
    emoji: '🏦',
    neighborhood: { ko: '톡타운', en: 'TokTown' },
    address: { ko: '톡타운 광장 동쪽', en: 'East of the plaza' },
    rating: 4.6,
    reviewCount: 412,
    priceText: { ko: '수수료 무료', en: 'No fees' },
    hours: { ko: '24시간', en: '24 hours' },
    signature: { ko: '해외 송금', en: 'Overseas transfer' },
    tags: [
      { ko: '송금', en: 'Remittance' },
      { ko: '환전', en: 'Exchange' },
      { ko: '충전', en: 'Top up' },
    ],
    benefit: { ko: '첫 송금 수수료 0원', en: 'First transfer free' },
    cashbackPct: 0,
    ticketKrw: 0,
    distanceM: 90,
    walkMin: 1,
    stampReward: 0,
    reviews: [],
    bx: 21,
    by: 14,
    bw: 4,
    bh: 3,
    skin: skins.lavender,
    route: [],
  },
  {
    id: 'center',
    kind: 'civic',
    category: 'info',
    name: { ko: '여행자 센터', en: 'Traveler Center' },
    emoji: '🧭',
    neighborhood: { ko: '톡타운', en: 'TokTown' },
    address: { ko: '톡타운 광장 서쪽', en: 'West of the plaza' },
    rating: 4.8,
    reviewCount: 233,
    priceText: { ko: '무료', en: 'Free' },
    hours: { ko: '매일 09:00 - 21:00', en: 'Daily 09:00 - 21:00' },
    signature: { ko: '동네 지도 받기', en: 'Pick up a local map' },
    tags: [
      { ko: '길찾기', en: 'Directions' },
      { ko: '생활 정보', en: 'Living info' },
    ],
    benefit: null,
    cashbackPct: 0,
    ticketKrw: 0,
    distanceM: 95,
    walkMin: 1,
    stampReward: 0,
    reviews: [],
    bx: 10,
    by: 14,
    bw: 4,
    bh: 3,
    skin: skins.teal,
    route: [],
  },
  {
    id: 'gukbap',
    kind: 'eatery',
    category: 'korean',
    name: { ko: '할매손국밥', en: "Grandma's Gukbap" },
    emoji: '🍲',
    neighborhood: { ko: '성수동', en: 'Seongsu-dong' },
    address: { ko: '성동구 성수이로 12길', en: '12-gil Seongsui-ro, Seongdong-gu' },
    rating: 4.7,
    reviewCount: 1284,
    priceText: { ko: '9,000원 안팎', en: 'Around KRW 9,000' },
    hours: { ko: '매일 07:00 - 21:00', en: 'Daily 07:00 - 21:00' },
    signature: { ko: '순대국밥', en: 'Sundae gukbap' },
    tags: [
      { ko: '혼밥 가능', en: 'Solo friendly' },
      { ko: '해장', en: 'Hangover cure' },
      { ko: '현금 없어도 OK', en: 'Cashless OK' },
    ],
    benefit: { ko: '톡페이 결제 시 5% 캐시백', en: '5% cashback with TokPay' },
    cashbackPct: 5,
    ticketKrw: 9000,
    distanceM: 320,
    walkMin: 5,
    stampReward: 30,
    reviews: [
      {
        author: { ko: '몽이', en: 'Mongi' },
        animal: 'dog',
        rating: 5,
        text: {
          ko: '국물이 진해서 추운 날엔 여기밖에 생각 안 나요.',
          en: 'The broth is so rich it is all I want on a cold day.',
        },
      },
      {
        author: { ko: '삐약', en: 'Piyak' },
        animal: 'bird',
        rating: 4,
        text: {
          ko: '점심시간엔 줄이 길어요. 11시 반쯤 가면 딱 좋아요.',
          en: 'Long line at lunch — go around 11:30 and you walk right in.',
        },
      },
    ],
    bx: 8,
    by: 17,
    bw: 4,
    bh: 3,
    skin: skins.coral,
    route: [
      {
        icon: '🚶',
        text: { ko: '톡타운 광장에서 성수역 3번 출구까지', en: 'Plaza to Seongsu Stn. Exit 3' },
        sub: { ko: '도보 4분 · 280m', en: '4 min walk · 280m' },
      },
      {
        icon: '🚶',
        text: { ko: '골목으로 좌회전 후 40m', en: 'Turn left into the alley, 40m' },
        sub: { ko: '도보 1분 · 파란 간판이 보여요', en: '1 min · look for the blue sign' },
      },
    ],
  },
  {
    id: 'cloudcoffee',
    kind: 'eatery',
    category: 'cafe',
    name: { ko: '구름커피', en: 'Cloud Coffee' },
    emoji: '☕',
    neighborhood: { ko: '연남동', en: 'Yeonnam-dong' },
    address: { ko: '마포구 성미산로 29길', en: '29-gil Seongmisan-ro, Mapo-gu' },
    rating: 4.5,
    reviewCount: 962,
    priceText: { ko: '5,500원 안팎', en: 'Around KRW 5,500' },
    hours: { ko: '매일 10:00 - 22:00', en: 'Daily 10:00 - 22:00' },
    signature: { ko: '흑임자 라떼', en: 'Black sesame latte' },
    tags: [
      { ko: '노트북 OK', en: 'Laptop friendly' },
      { ko: '조용함', en: 'Quiet' },
      { ko: '영어 메뉴', en: 'English menu' },
    ],
    benefit: { ko: '톡페이 결제 시 아메리카노 사이즈업', en: 'Free size-up with TokPay' },
    cashbackPct: 2,
    ticketKrw: 5500,
    distanceM: 610,
    walkMin: 9,
    stampReward: 25,
    reviews: [
      {
        author: { ko: '루비', en: 'Ruby' },
        animal: 'cat',
        rating: 5,
        text: {
          ko: '창가 자리가 정말 좋아요. 하루 종일 앉아 있었어요.',
          en: 'The window seats are perfect. I sat there all afternoon.',
        },
      },
      {
        author: { ko: '토토', en: 'Toto' },
        animal: 'rabbit',
        rating: 4,
        text: {
          ko: '흑임자 라떼는 꼭 드셔보세요. 디저트는 조금 달아요.',
          en: 'Get the black sesame latte. Desserts run a little sweet.',
        },
      },
    ],
    bx: 23,
    by: 20,
    bw: 3,
    bh: 3,
    skin: skins.mustard,
    route: [
      {
        icon: '🚌',
        text: { ko: '마을 정류장에서 271번 승차', en: 'Bus 271 from the town stop' },
        sub: { ko: '3정거장 · 8분', en: '3 stops · 8 min' },
      },
      {
        icon: '🚶',
        text: { ko: '연남동 경의선 숲길 방향 150m', en: '150m toward Gyeongui Line Forest Park' },
        sub: { ko: '도보 2분', en: '2 min walk' },
      },
    ],
  },
  {
    id: 'tteok',
    kind: 'eatery',
    category: 'snack',
    name: { ko: '왕떡볶이', en: 'King Tteokbokki' },
    emoji: '🌶️',
    neighborhood: { ko: '신당동', en: 'Sindang-dong' },
    address: { ko: '중구 다산로 33', en: '33 Dasan-ro, Jung-gu' },
    rating: 4.4,
    reviewCount: 2104,
    priceText: { ko: '6,000원 안팎', en: 'Around KRW 6,000' },
    hours: { ko: '매일 11:00 - 02:00', en: 'Daily 11:00 - 02:00' },
    signature: { ko: '즉석 떡볶이', en: 'Table-cooked tteokbokki' },
    tags: [
      { ko: '매움', en: 'Spicy' },
      { ko: '늦게까지', en: 'Open late' },
      { ko: '2인 이상', en: 'Better for 2+' },
    ],
    benefit: { ko: '톡페이 결제 시 사리 1개 무료', en: 'Free noodle add-on with TokPay' },
    cashbackPct: 4,
    ticketKrw: 12000,
    distanceM: 1450,
    walkMin: 21,
    stampReward: 35,
    reviews: [
      {
        author: { ko: '초코', en: 'Choco' },
        animal: 'bear',
        rating: 5,
        text: {
          ko: '라면사리 넣고 끓이면 진짜 최고예요. 매운맛 조절 가능!',
          en: 'Add ramen noodles and it is unbeatable. You can dial the spice down.',
        },
      },
      {
        author: { ko: '삐약', en: 'Piyak' },
        animal: 'bird',
        rating: 4,
        text: { ko: '혼자 가긴 좀 부담스러운 양이에요.', en: 'The portions are a lot for one person.' },
      },
    ],
    bx: 13,
    by: 23,
    bw: 3,
    bh: 3,
    skin: skins.rose,
    route: [
      {
        icon: '🚇',
        text: { ko: '6호선 신당역 하차', en: 'Line 6 to Sindang Stn.' },
        sub: { ko: '5정거장 · 14분', en: '5 stops · 14 min' },
      },
      {
        icon: '🚶',
        text: { ko: '1번 출구에서 떡볶이 골목까지', en: 'Exit 1 to the tteokbokki alley' },
        sub: { ko: '도보 5분 · 350m', en: '5 min walk · 350m' },
      },
    ],
  },
  {
    id: 'haru',
    kind: 'eatery',
    category: 'sushi',
    name: { ko: '하루 오마카세', en: 'Haru Omakase' },
    emoji: '🍣',
    neighborhood: { ko: '청담동', en: 'Cheongdam-dong' },
    address: { ko: '강남구 도산대로 512', en: '512 Dosan-daero, Gangnam-gu' },
    rating: 4.9,
    reviewCount: 318,
    priceText: { ko: '88,000원 코스', en: 'KRW 88,000 course' },
    hours: { ko: '화-일 18:00 - 23:00', en: 'Tue-Sun 18:00 - 23:00' },
    signature: { ko: '저녁 오마카세 12피스', en: '12-piece dinner omakase' },
    tags: [
      { ko: '예약 필수', en: 'Reservation only' },
      { ko: '기념일', en: 'Special occasion' },
      { ko: '카운터석', en: 'Counter seating' },
    ],
    benefit: { ko: '톡페이 예약 시 디저트 서비스', en: 'Dessert on the house via TokPay' },
    cashbackPct: 3,
    ticketKrw: 88000,
    distanceM: 5200,
    walkMin: 38,
    stampReward: 60,
    reviews: [
      {
        author: { ko: '루비', en: 'Ruby' },
        animal: 'cat',
        rating: 5,
        text: {
          ko: '생일에 갔는데 평생 기억할 것 같아요. 예약은 한 달 전에.',
          en: 'Went for my birthday and will remember it forever. Book a month ahead.',
        },
      },
      {
        author: { ko: '몽이', en: 'Mongi' },
        animal: 'dog',
        rating: 5,
        text: { ko: '셰프님이 영어로도 설명해주셔서 편했어요.', en: 'The chef explains each piece in English too.' },
      },
    ],
    bx: 20,
    by: 23,
    bw: 4,
    bh: 3,
    skin: skins.brick,
    route: [
      {
        icon: '🚇',
        text: { ko: '수인분당선 압구정로데오역', en: 'Suin-Bundang Line to Apgujeong Rodeo' },
        sub: { ko: '9정거장 · 26분', en: '9 stops · 26 min' },
      },
      {
        icon: '🚶',
        text: { ko: '4번 출구에서 도산공원 방향', en: 'Exit 4, head toward Dosan Park' },
        sub: { ko: '도보 6분 · 420m', en: '6 min walk · 420m' },
      },
    ],
  },
  {
    id: 'banhmi',
    kind: 'eatery',
    category: 'vietnamese',
    name: { ko: '연남 반미', en: 'Yeonnam Banh Mi' },
    emoji: '🥖',
    neighborhood: { ko: '연남동', en: 'Yeonnam-dong' },
    address: { ko: '마포구 동교로 46길', en: '46-gil Donggyo-ro, Mapo-gu' },
    rating: 4.6,
    reviewCount: 741,
    priceText: { ko: '8,500원 안팎', en: 'Around KRW 8,500' },
    hours: { ko: '월-토 11:00 - 20:00', en: 'Mon-Sat 11:00 - 20:00' },
    signature: { ko: '돼지고기 반미 + 연유커피', en: 'Pork banh mi + egg coffee' },
    tags: [
      { ko: '테이크아웃', en: 'Takeout' },
      { ko: '베트남어 가능', en: 'Vietnamese spoken' },
      { ko: '가성비', en: 'Great value' },
    ],
    benefit: { ko: '톡페이 결제 시 연유커피 1,000원', en: 'Egg coffee for KRW 1,000 with TokPay' },
    cashbackPct: 5,
    ticketKrw: 8500,
    distanceM: 680,
    walkMin: 10,
    stampReward: 30,
    reviews: [
      {
        author: { ko: '토토', en: 'Toto' },
        animal: 'rabbit',
        rating: 5,
        text: { ko: '빵이 바삭해서 계속 생각나요. 포장해서 공원 가기 좋아요.', en: 'Crackly bread — perfect to take to the park.' },
      },
      {
        author: { ko: '초코', en: 'Choco' },
        animal: 'bear',
        rating: 4,
        text: { ko: '고수 빼달라고 하면 빼주세요.', en: 'They will leave out the cilantro if you ask.' },
      },
    ],
    bx: 25,
    by: 16,
    bw: 3,
    bh: 3,
    skin: skins.moss,
    route: [
      {
        icon: '🚌',
        text: { ko: '마을 정류장에서 271번 승차', en: 'Bus 271 from the town stop' },
        sub: { ko: '3정거장 · 8분', en: '3 stops · 8 min' },
      },
      {
        icon: '🚶',
        text: { ko: '동교로 골목 안쪽 80m', en: '80m into the Donggyo-ro alley' },
        sub: { ko: '도보 2분', en: '2 min walk' },
      },
    ],
  },
  {
    id: 'grill',
    kind: 'eatery',
    category: 'grill',
    name: { ko: '망원 화로구이', en: 'Mangwon Charcoal Grill' },
    emoji: '🥩',
    neighborhood: { ko: '망원동', en: 'Mangwon-dong' },
    address: { ko: '마포구 망원로 8길', en: '8-gil Mangwon-ro, Mapo-gu' },
    rating: 4.8,
    reviewCount: 1533,
    priceText: { ko: '1인 17,000원 안팎', en: 'Around KRW 17,000 pp' },
    hours: { ko: '매일 16:00 - 24:00', en: 'Daily 16:00 - 24:00' },
    signature: { ko: '숯불 삼겹살', en: 'Charcoal samgyeopsal' },
    tags: [
      { ko: '회식', en: 'Group dinner' },
      { ko: '숯불', en: 'Charcoal' },
      { ko: '웨이팅 있음', en: 'Expect a wait' },
    ],
    benefit: { ko: '톡페이 결제 시 된장찌개 무료', en: 'Free jjigae with TokPay' },
    cashbackPct: 4,
    ticketKrw: 34000,
    distanceM: 890,
    walkMin: 13,
    stampReward: 40,
    reviews: [
      {
        author: { ko: '몽이', en: 'Mongi' },
        animal: 'dog',
        rating: 5,
        text: { ko: '숯불 향이 진짜예요. 6시 전에 가야 자리 있어요.', en: 'Real charcoal smoke. Arrive before 6 for a table.' },
      },
      {
        author: { ko: '루비', en: 'Ruby' },
        animal: 'cat',
        rating: 5,
        text: { ko: '사장님이 고기 다 구워주셔서 편해요.', en: 'The owner grills everything for you.' },
      },
    ],
    bx: 9,
    by: 23,
    bw: 4,
    bh: 3,
    skin: skins.brick,
    route: [
      {
        icon: '🚌',
        text: { ko: '마을 정류장에서 마포08 승차', en: 'Mapo08 shuttle from the town stop' },
        sub: { ko: '5정거장 · 11분', en: '5 stops · 11 min' },
      },
      {
        icon: '🚶',
        text: { ko: '망원시장 지나 골목 우회전', en: 'Past Mangwon Market, right into the alley' },
        sub: { ko: '도보 3분 · 210m', en: '3 min walk · 210m' },
      },
    ],
  },
]

export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]))

export const EATERIES = PLACES.filter((p) => p.kind === 'eatery')

/**
 * Coordinates are continuous, with tile (i,j) spanning corners (i,j)–(i+1,j+1)
 * and centered at (i+0.5, j+0.5). A building occupies tiles
 * [bx .. bx+bw-1] × [by .. by+bh-1].
 */

/** Tile index a resident stands on to enter — one step south of the footprint. */
export function doorTileOf(p: Place): { tx: number; ty: number } {
  return { tx: p.bx + Math.floor(p.bw / 2), ty: p.by + p.bh }
}

/** Center of the door tile, in world coordinates. */
export function doorOf(p: Place): { x: number; y: number } {
  const { tx, ty } = doorTileOf(p)
  return { x: tx + 0.5, y: ty + 0.5 }
}

export const CATEGORY_LABEL: Record<PlaceCategory, L> = {
  korean: { ko: '한식', en: 'Korean' },
  cafe: { ko: '카페', en: 'Cafe' },
  snack: { ko: '분식', en: 'Snacks' },
  sushi: { ko: '스시', en: 'Sushi' },
  vietnamese: { ko: '베트남', en: 'Vietnamese' },
  grill: { ko: '고기', en: 'BBQ' },
  market: { ko: '마켓', en: 'Market' },
  bank: { ko: '금융', en: 'Finance' },
  info: { ko: '안내', en: 'Info' },
  home: { ko: '집', en: 'Home' },
}
