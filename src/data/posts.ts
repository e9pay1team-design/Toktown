import type { L } from '../i18n'

/**
 * Plaza board posts. Seed posts carry a pre-written relative timestamp so the
 * prototype never has to fake date math; posts the player writes get "just now".
 */
export interface Post {
  id: string
  author: L
  /** Matches an NPC animal type so the avatar can be drawn to match. */
  animal: 'cat' | 'dog' | 'bear' | 'rabbit' | 'bird' | 'you'
  when: L
  text: L
  likes: number
  placeId?: string
  /** True for posts the player wrote this session. */
  mine?: boolean
}

export const SEED_POSTS: Post[] = [
  {
    id: 'seed1',
    author: { ko: '몽이', en: 'Mongi' },
    animal: 'dog',
    when: { ko: '12분 전', en: '12 min ago' },
    text: {
      ko: '오늘 성수동 국밥집 웨이팅 없어요! 지금 가면 바로 먹을 수 있어요 🍲',
      en: 'No line at the Seongsu gukbap place right now. Go go go 🍲',
    },
    likes: 24,
    placeId: 'gukbap',
  },
  {
    id: 'seed2',
    author: { ko: '루비', en: 'Ruby' },
    animal: 'cat',
    when: { ko: '1시간 전', en: '1 hour ago' },
    text: {
      ko: '구름커피 2층에 콘센트 있는 자리 4개 있어요. 작업하기 좋아요.',
      en: 'Cloud Coffee has four outlet seats upstairs. Great for getting work done.',
    },
    likes: 41,
    placeId: 'cloudcoffee',
  },
  {
    id: 'seed3',
    author: { ko: '삐약', en: 'Piyak' },
    animal: 'bird',
    when: { ko: '3시간 전', en: '3 hours ago' },
    text: {
      ko: '이번 주에 톡페이로 결제하면 마을 상점 물건이 다 할인이래요. 벤치 드디어 샀다!',
      en: 'Town shop is discounted for TokPay payments this week. Finally got my bench!',
    },
    likes: 58,
  },
  {
    id: 'seed4',
    author: { ko: '토토', en: 'Toto' },
    animal: 'rabbit',
    when: { ko: '5시간 전', en: '5 hours ago' },
    text: {
      ko: '반미 포장해서 광장 벤치에서 먹었는데 완벽했어요. 다들 해보세요 🥖',
      en: 'Took a banh mi to the plaza bench. Perfect afternoon. Try it 🥖',
    },
    likes: 33,
    placeId: 'banhmi',
  },
  {
    id: 'seed5',
    author: { ko: '초코', en: 'Choco' },
    animal: 'bear',
    when: { ko: '어제', en: 'Yesterday' },
    text: {
      ko: '망원 화로구이 6시 전에 갔는데도 30분 웨이팅... 그래도 맛있었어요 🥩',
      en: 'Got to Mangwon Grill before 6 and still waited 30 min. Worth it though 🥩',
    },
    likes: 47,
    placeId: 'grill',
  },
]
