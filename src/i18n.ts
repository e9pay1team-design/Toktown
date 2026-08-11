/**
 * Minimal two-locale dictionary. Entries are `[ko, en]` tuples so the table
 * stays readable as one column of Korean and one of English.
 *
 * TokPay's core audience includes foreign residents in Korea, so every piece
 * of chrome needs an English face — the language toggle is a product feature
 * here, not an afterthought.
 */

export type Lang = 'ko' | 'en'

/** A piece of content that exists in both locales. */
export interface L {
  ko: string
  en: string
}

export function loc(text: L, lang: Lang): string {
  return text[lang]
}

const S = {
  'app.name': ['톡타운', 'TokTown'],
  'app.tagline': ['톡페이가 만든 우리 동네', 'Your neighborhood, by TokPay'],

  'hud.coins': ['톡코인', 'Coins'],
  'hud.balance': ['톡페이 잔액', 'TokPay'],
  'hud.weather.sunny': ['맑음', 'Sunny'],
  'hud.weather.cloudy': ['흐림', 'Cloudy'],
  'hud.weather.rain': ['비', 'Rain'],

  'dock.town': ['마을', 'Town'],
  'dock.eats': ['맛집', 'Eats'],
  'dock.plaza': ['광장', 'Plaza'],
  'dock.bag': ['상점', 'Shop'],
  'dock.me': ['나', 'Me'],

  'act.enter': ['들어가기', 'Enter'],
  'act.talk': ['말 걸기', 'Talk'],
  'act.read': ['게시판 보기', 'Read board'],
  'act.home': ['집에 들어가기', 'Go home'],
  'act.close': ['닫기', 'Close'],
  'act.cancel': ['취소', 'Cancel'],
  'act.confirm': ['확인', 'OK'],
  'act.next': ['다음', 'Next'],
  'act.back': ['뒤로', 'Back'],

  'place.guideHere': ['마을에서 안내받기', 'Guide me here'],
  'place.route': ['실제 길찾기', 'Real directions'],
  'place.stamp': ['도장 받기', 'Get stamp'],
  'place.stamped': ['도장 완료', 'Stamped'],
  'place.pay': ['톡페이로 결제', 'Pay with TokPay'],
  'place.signature': ['대표 메뉴', 'Signature'],
  'place.hours': ['영업시간', 'Hours'],
  'place.benefit': ['톡페이 혜택', 'TokPay perk'],
  'place.reviews': ['주민 한줄평', 'Resident reviews'],
  'place.noBenefit': ['제휴 준비 중', 'Partnership coming soon'],
  'place.walk': ['도보 {n}분', '{n} min walk'],

  'eats.title': ['맛집탐방', 'Eats'],
  'eats.subtitle': ['마을 건물은 실제 가게와 연결돼 있어요', 'Every town building maps to a real venue'],
  'eats.sortNear': ['가까운 순', 'Nearest'],
  'eats.sortRating': ['평점 순', 'Top rated'],
  'eats.sortStamp': ['도장 안 받은 곳', 'Not stamped'],
  'eats.empty': ['조건에 맞는 가게가 없어요', 'No places match'],

  'nav.title': ['길찾기', 'Directions'],
  'nav.guiding': ['안내 중', 'Guiding'],
  'nav.arrived': ['도착했어요!', 'You have arrived!'],
  'nav.stop': ['안내 종료', 'Stop'],
  'nav.tilesLeft': ['{n}칸 남음', '{n} tiles left'],
  'nav.noPath': ['길을 찾을 수 없어요', 'No route found'],
  'nav.realRoute': ['실제 경로 (예시)', 'Real route (sample)'],
  'nav.fromHere': ['현재 위치에서', 'From your location'],
  'nav.openMap': ['지도 앱으로 열기', 'Open in map app'],
  'nav.mapNote': [
    '프로토타입에서는 지도 API 대신 예시 경로를 보여줍니다.',
    'The prototype shows a sample route instead of a live map API.',
  ],

  'plaza.title': ['마을 광장', 'Village Plaza'],
  'plaza.subtitle': ['주민들이 남긴 이야기', 'What the residents are saying'],
  'plaza.write': ['글 쓰기', 'New post'],
  'plaza.placeholder': ['마을에 무슨 일이 있었나요?', "What's happening in town?"],
  'plaza.post': ['올리기', 'Post'],
  'plaza.likes': ['좋아요 {n}', '{n} likes'],
  'plaza.attach': ['가게 태그', 'Tag a place'],
  'plaza.none': ['태그 없음', 'No tag'],
  'plaza.you': ['나', 'You'],
  'plaza.residents': ['접속 중인 주민', 'Residents online'],

  'shop.title': ['마을 상점', 'Town Shop'],
  'shop.subtitle': ['톡코인으로 마을을 꾸며보세요', 'Spend coins to decorate the town'],
  'shop.buy': ['놓기', 'Place'],
  'shop.cant': ['코인이 부족해요', 'Not enough coins'],
  'shop.placing': ['놓을 곳을 탭하세요', 'Tap where it goes'],
  'shop.placed': ['{name} 설치 완료!', '{name} placed!'],
  'shop.blocked': ['여기엔 놓을 수 없어요', "Can't place that here"],
  'shop.owned': ['설치한 물건 {n}개', '{n} items placed'],

  'me.title': ['내 여권', 'My Passport'],
  'me.stamps': ['맛집 도장', 'Food stamps'],
  'me.stampCount': ['{n} / {total} 수집', '{n} / {total} collected'],
  'me.wallet': ['톡페이 지갑', 'TokPay wallet'],
  'me.walletNote': [
    '톡페이로 결제하면 톡코인이 적립되고, 코인으로 마을을 꾸밀 수 있어요.',
    'Pay with TokPay to earn coins, then spend them decorating your town.',
  ],
  'me.simulate': ['결제 시뮬레이션', 'Simulate a payment'],
  'me.lang': ['언어', 'Language'],
  'me.reset': ['진행 상황 초기화', 'Reset progress'],
  'me.resetDone': ['초기화했어요', 'Progress reset'],
  'me.visited': ['방문한 곳', 'Visited'],

  'quest.title': ['오늘의 할 일', "Today's to-do"],
  'quest.stamp': ['맛집 도장 1개 받기', 'Collect 1 food stamp'],
  'quest.post': ['광장에 글 1개 남기기', 'Post once in the plaza'],
  'quest.pay': ['톡페이로 1번 결제하기', 'Pay once with TokPay'],
  'quest.done': ['모두 완료! 내일 또 만나요', 'All done! See you tomorrow'],
  'quest.reward': ['+{n} 코인', '+{n} coins'],

  'toast.stamp': ['{name} 도장 획득! +{n} 코인', '{name} stamp! +{n} coins'],
  'toast.alreadyStamped': ['이미 받은 도장이에요', 'Already stamped'],
  'toast.paid': ['{amount} 결제 완료 · +{n} 코인 적립', 'Paid {amount} · +{n} coins'],
  'toast.lowBalance': ['톡페이 잔액이 부족해요', 'TokPay balance too low'],
  'toast.questDone': ['할 일 완료! +{n} 코인', 'To-do complete! +{n} coins'],
  'toast.posted': ['광장에 글을 올렸어요', 'Posted to the plaza'],

  'tip.move': ['화면을 끌어서 이동', 'Drag to move'],
  'tip.action': ['가까이 가면 버튼이 나와요', 'Get close for the action button'],

  'intro.title': ['톡타운에 온 걸 환영해요', 'Welcome to TokTown'],
  'intro.body': [
    '여기는 톡페이 생태계의 마을이에요. 마을을 돌아다니며 실제 맛집을 찾고, 길을 안내받고, 주민들과 이야기를 나눠보세요.',
    'This is the village side of the TokPay ecosystem. Wander around to discover real venues, get directions, and chat with your neighbors.',
  ],
  'intro.start': ['마을로 들어가기', 'Enter the town'],
  'intro.name': ['이름', 'Name'],
  'intro.namePlaceholder': ['주민 이름', 'Resident name'],
} satisfies Record<string, [string, string]>

export type StringKey = keyof typeof S

export function t(key: StringKey, lang: Lang, vars?: Record<string, string | number>): string {
  const entry = S[key] as [string, string]
  let out = lang === 'ko' ? entry[0] : entry[1]
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v))
  }
  return out
}
