/**
 * Isometric (2:1 quarter-view) projection helpers.
 *
 * World space is a tile grid (x = east, y = south). Screen space is the
 * classic 2:1 diamond projection: +x goes right-down, +y goes left-down,
 * so both the +x and +y faces of a box are visible to the camera.
 */

/** Tile width in screen px. */
export const TW = 64
/** Tile height in screen px (half of TW → 2:1 isometric). */
export const TH = 32

export interface Screen {
  sx: number
  sy: number
}

export function toScreen(x: number, y: number): Screen {
  return { sx: (x - y) * (TW / 2), sy: (x + y) * (TH / 2) }
}

export function toWorld(sx: number, sy: number): { x: number; y: number } {
  const a = sx / (TW / 2)
  const b = sy / (TH / 2)
  return { x: (b + a) / 2, y: (b - a) / 2 }
}

/**
 * Painter's-algorithm depth key. Larger draws later (in front).
 * Tie-broken by height so props stack predictably on the same tile.
 */
export function depthOf(x: number, y: number, bias = 0): number {
  return x + y + bias
}

/** Trace the diamond outline of one tile onto the current path. */
export function tilePath(ctx: CanvasRenderingContext2D, x: number, y: number, grow = 0.6): void {
  const { sx, sy } = toScreen(x, y)
  const hw = TW / 2 + grow
  const hh = TH / 2 + grow
  ctx.beginPath()
  ctx.moveTo(sx, sy - hh)
  ctx.lineTo(sx + hw, sy)
  ctx.lineTo(sx, sy + hh)
  ctx.lineTo(sx - hw, sy)
  ctx.closePath()
}

/** Trace the diamond covering a rectangular footprint from (x0,y0) to (x1,y1). */
export function footprintPath(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  lift = 0,
): void {
  const a = toScreen(x0, y0)
  const b = toScreen(x1, y0)
  const c = toScreen(x1, y1)
  const d = toScreen(x0, y1)
  ctx.beginPath()
  ctx.moveTo(a.sx, a.sy - lift)
  ctx.lineTo(b.sx, b.sy - lift)
  ctx.lineTo(c.sx, c.sy - lift)
  ctx.lineTo(d.sx, d.sy - lift)
  ctx.closePath()
}
