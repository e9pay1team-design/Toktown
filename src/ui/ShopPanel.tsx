import { SHOP_ITEMS, type ShopItem } from '../data/shop'
import { useStore } from '../store'
import { t } from '../i18n'
import { Sheet } from './bits'

/** Coin sink. Picking an item drops you back into the town in placement mode. */
export function ShopPanel({
  onClose,
  onPick,
}: {
  onClose: () => void
  onPick: (item: ShopItem) => void
}) {
  const s = useStore()
  const lang = s.lang

  return (
    <Sheet
      title={t('shop.title', lang)}
      subtitle={`${t('shop.subtitle', lang)} · 🪙 ${s.coins}`}
      onClose={onClose}
      tall
    >
      <p className="note" style={{ marginTop: 0, marginBottom: 12 }}>
        {t('shop.owned', lang, { n: s.placed.length })}
      </p>
      <div className="shop-grid">
        {SHOP_ITEMS.map((item) => {
          const afford = s.coins >= item.cost
          return (
            <button
              className="shop-item"
              key={item.id}
              data-afford={afford}
              disabled={!afford}
              onClick={() => onPick(item)}
            >
              <span className="em" aria-hidden>
                {item.emoji}
              </span>
              <b>{item.name[lang]}</b>
              <small>{item.note[lang]}</small>
              <span className="price">🪙 {item.cost}</span>
            </button>
          )
        })}
      </div>
      <div className="spacer" />
    </Sheet>
  )
}
