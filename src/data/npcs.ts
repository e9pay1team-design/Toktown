import type { L } from '../i18n'
import type { CharacterSkin } from '../engine/draw'

/** Animal residents. They wander near an anchor tile and chatter in bubbles. */
export interface Npc {
  id: string
  name: L
  skin: CharacterSkin
  /** Home tile the resident drifts around. */
  anchor: { x: number; y: number }
  radius: number
  /** Short lines shown in the floating bubble as you pass by. */
  chatter: L[]
  /** Full conversation, shown one line at a time when you talk to them. */
  dialogue: L[]
  /** Place this resident will point you toward. */
  recommends?: string
}

export const NPCS: Npc[] = [
  {
    id: 'mongi',
    name: { ko: '몽이', en: 'Mongi' },
    skin: { body: '#ef8f6d', bodyDark: '#d2704f', fur: '#f8e3c8', furDark: '#cfa677', ear: 'dog' },
    anchor: { x: 17.5, y: 21.5 },
    radius: 3,
    chatter: [
      { ko: '오늘 국밥 어때?', en: 'Gukbap weather, right?' },
      { ko: '산책 중이야!', en: 'Just out for a walk!' },
    ],
    dialogue: [
      {
        ko: '어! 새로 온 주민이구나. 톡타운에 온 걸 환영해!',
        en: 'Oh! You must be the new resident. Welcome to TokTown!',
      },
      {
        ko: '여기선 마을을 돌아다니면 실제 가게로 이어져. 신기하지?',
        en: 'Wander around here and the buildings take you to real venues. Neat, right?',
      },
      {
        ko: '추운 날엔 성수동 국밥집이 최고야. 톡페이로 결제하면 캐시백도 있어!',
        en: 'On a cold day nothing beats the gukbap place in Seongsu. TokPay even gives cashback.',
      },
    ],
    recommends: 'gukbap',
  },
  {
    id: 'ruby',
    name: { ko: '루비', en: 'Ruby' },
    skin: { body: '#a596e0', bodyDark: '#8375c4', fur: '#f4f0fb', furDark: '#b6a4e2', ear: 'cat' },
    anchor: { x: 19.5, y: 16.5 },
    radius: 3,
    chatter: [
      { ko: '커피 마시러 갈래?', en: 'Coffee? Yes please.' },
      { ko: '창가 자리가 최고야.', en: 'Window seats are the best.' },
    ],
    dialogue: [
      { ko: '안녕! 나는 루비. 카페 탐험이 취미야.', en: "Hi! I'm Ruby. Cafe hopping is my whole thing." },
      {
        ko: '연남동에 흑임자 라떼 잘하는 곳이 있어. 노트북 들고 가도 눈치 안 줘.',
        en: 'There is a place in Yeonnam with a great black sesame latte. Laptop friendly, too.',
      },
      {
        ko: '도장 모으고 있어? 다 모으면 여권이 꽉 차서 기분 좋아.',
        en: 'Collecting stamps? A full passport is a very good feeling.',
      },
    ],
    recommends: 'cloudcoffee',
  },
  {
    id: 'choco',
    name: { ko: '초코', en: 'Choco' },
    skin: { body: '#f0b455', bodyDark: '#cf9137', fur: '#c98f5e', furDark: '#a5713f', ear: 'bear' },
    anchor: { x: 14.5, y: 17.5 },
    radius: 3,
    chatter: [
      { ko: '매운 거 먹고 싶다...', en: 'Craving something spicy...' },
      { ko: '오늘도 배고파.', en: 'Hungry again.' },
    ],
    dialogue: [
      { ko: '으음... 배고파. 아, 안녕!', en: 'Mmm... hungry. Oh, hi!' },
      {
        ko: '신당동 떡볶이 골목 알아? 라면사리 꼭 넣어야 해.',
        en: 'Know the tteokbokki alley in Sindang? You have to add ramen noodles.',
      },
      {
        ko: '광장 게시판에 후기 남기면 다른 주민들이 좋아해 줘.',
        en: 'Leave a review on the plaza board and the neighbors will love you for it.',
      },
    ],
    recommends: 'tteok',
  },
  {
    id: 'toto',
    name: { ko: '토토', en: 'Toto' },
    skin: { body: '#7fd1c0', bodyDark: '#59aa9a', fur: '#fdfaf3', furDark: '#d3c7ac', ear: 'rabbit' },
    anchor: { x: 12.5, y: 22.5 },
    radius: 3,
    chatter: [
      { ko: '반미 포장해 갈까?', en: 'Banh mi to go?' },
      { ko: '공원 소풍 가고 싶어.', en: 'I want a picnic.' },
    ],
    dialogue: [
      { ko: '반갑다 반갑다! 나는 토토야.', en: 'Hello hello! I am Toto.' },
      {
        ko: '연남동 반미 가게, 빵이 진짜 바삭해. 포장해서 공원 가면 완벽해.',
        en: 'The banh mi place in Yeonnam has properly crackly bread. Take it to the park.',
      },
      {
        ko: '길 모르겠으면 가게에서 "마을에서 안내받기" 눌러 봐. 발자국이 생겨!',
        en: 'Lost? Tap "Guide me here" at a venue and a trail of footprints appears.',
      },
    ],
    recommends: 'banhmi',
  },
  {
    id: 'piyak',
    name: { ko: '삐약', en: 'Piyak' },
    skin: { body: '#63aee0', bodyDark: '#4489bb', fur: '#fff3c4', furDark: '#e2c162', ear: 'bird' },
    anchor: { x: 23.5, y: 18.5 },
    radius: 3,
    chatter: [
      { ko: '송금은 여기서!', en: 'Send money right here!' },
      { ko: '수수료 아까워 하지 마.', en: 'Do not overpay on fees.' },
    ],
    dialogue: [
      { ko: '삐약! 톡페이 뱅크 앞을 지키고 있어.', en: 'Piyak! I keep watch outside TokPay Bank.' },
      {
        ko: '여기서 충전하면 마을에서 결제할 수 있어. 결제하면 톡코인이 쌓여!',
        en: 'Top up here and you can pay around town. Paying earns you coins.',
      },
      {
        ko: '톡코인으로 마을 상점에서 나무나 벤치를 살 수 있어. 마을이 네 것이 되는 거야.',
        en: 'Spend coins at the town shop on trees and benches. The town becomes yours.',
      },
    ],
    recommends: 'grill',
  },
]

export const NPC_BY_ID: Record<string, Npc> = Object.fromEntries(NPCS.map((n) => [n.id, n]))
