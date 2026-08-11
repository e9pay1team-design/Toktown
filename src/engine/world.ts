import { PLACES, doorTileOf, type Place } from '../data/places'

/**
 * The town is generated once, deterministically, from a fixed seed: a blobby
 * island of grass ringed with sand, a pond to the north, a stone plaza in the
 * middle, and footpaths carved by breadth-first search from the plaza out to
 * every building door.
 *
 * Build order matters. Everything that can block a tile — buildings, plaza
 * furniture — claims its ground *before* the paths are carved, so BFS routes
 * around it and no walkway is ever severed by a fountain dropped on top of it.
 * Scatter props come last and are forbidden from blocking a path tile.
 */

export const W = 34
export const H = 34
/** Island / plaza center, in tile indices. */
export const CX = 17
export const CY = 17
const PLAZA_R = 3.7
const POND = { x: 17.5, y: 9.5, r: 2.2 }
const SEED = 20260811

export const T = {
  Water: 0,
  Sand: 1,
  Grass: 2,
  GrassDark: 3,
  Path: 4,
} as const
export type TerrainId = (typeof T)[keyof typeof T]

export type PropType =
  | 'tree'
  | 'pine'
  | 'bush'
  | 'flower'
  | 'rock'
  | 'lamp'
  | 'bench'
  | 'sign'
  | 'fountain'
  | 'board'
  | 'stall'
  | 'planter'
  | 'balloon'
  | 'lantern'

export interface Prop {
  id: string
  type: PropType
  /** World position. Tile (i,j) is centered at (i+0.5, j+0.5). */
  x: number
  y: number
  blocking: boolean
  /** Per-instance variant seed, 0..1, so identical props still differ. */
  v: number
  /** Marks shop items the player placed themselves. */
  placed?: boolean
}

export interface World {
  terrain: Uint8Array
  /** Static collision: water, building footprints, blocking props. */
  blocked: Uint8Array
  props: Prop[]
  buildings: Place[]
  /** Water tiles touching land — the only ones that get animated foam. */
  shore: Int32Array
  spawn: { x: number; y: number }
  /** Plaza tile the footpath network fans out from. */
  hub: { tx: number; ty: number }
}

export function idx(tx: number, ty: number): number {
  return ty * W + tx
}

export function inBounds(tx: number, ty: number): boolean {
  return tx >= 0 && ty >= 0 && tx < W && ty < H
}

function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Stable per-tile hash — terrain variety without storing another array. */
export function tileHash(tx: number, ty: number): number {
  let h = (tx * 374761393 + ty * 668265263) ^ SEED
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function islandRadius(ang: number): number {
  return (
    13.4 +
    1.5 * Math.sin(ang * 3 + 0.7) +
    1.0 * Math.cos(ang * 2 - 1.2) +
    0.7 * Math.sin(ang * 5 + 2.1)
  )
}

export function isPlaza(tx: number, ty: number): boolean {
  return Math.hypot(tx + 0.5 - (CX + 0.5), ty + 0.5 - (CY + 0.5)) < PLAZA_R
}

/** Four-way BFS over walkable tiles. Returns tile indices from → to, or null. */
export function findPath(
  blocked: Uint8Array,
  from: { tx: number; ty: number },
  to: { tx: number; ty: number },
  extraBlocked?: Set<number>,
): number[] | null {
  if (!inBounds(from.tx, from.ty) || !inBounds(to.tx, to.ty)) return null
  const start = idx(from.tx, from.ty)
  const goal = idx(to.tx, to.ty)
  if (start === goal) return [start]

  const prev = new Int32Array(W * H).fill(-1)
  const seen = new Uint8Array(W * H)
  const queue = new Int32Array(W * H)
  let head = 0
  let tail = 0
  queue[tail++] = start
  seen[start] = 1

  while (head < tail) {
    const cur = queue[head++]
    if (cur === goal) break
    const cx = cur % W
    const cy = (cur - cx) / W
    for (let d = 0; d < 4; d++) {
      const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0)
      const ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0)
      if (!inBounds(nx, ny)) continue
      const ni = idx(nx, ny)
      if (seen[ni]) continue
      // The goal tile itself may be occupied; still allow arriving at it.
      if (ni !== goal && (blocked[ni] || extraBlocked?.has(ni))) continue
      seen[ni] = 1
      prev[ni] = cur
      queue[tail++] = ni
    }
  }

  if (!seen[goal]) return null
  const out: number[] = []
  for (let cur = goal; cur !== -1; cur = prev[cur]) {
    out.push(cur)
    if (cur === start) break
  }
  return out.reverse()
}

export function buildWorld(): World {
  const terrain = new Uint8Array(W * H)
  const blocked = new Uint8Array(W * H)
  const rng = mulberry32(SEED)
  const props: Prop[] = []
  let pid = 0

  const addProp = (type: PropType, x: number, y: number, blocking: boolean, v = rng()) => {
    const tx = Math.floor(x)
    const ty = Math.floor(y)
    // Never let a prop block a walkway — paths are the guaranteed route network.
    const canBlock = blocking && inBounds(tx, ty) && terrain[idx(tx, ty)] !== T.Path
    props.push({ id: `p${pid++}`, type, x, y, blocking: canBlock, v })
    if (canBlock) blocked[idx(tx, ty)] = 1
  }

  // 1. Island: grass core, sand beach, ocean beyond.
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const dx = tx - CX
      const dy = ty - CY
      const r = Math.hypot(dx, dy)
      const R = islandRadius(Math.atan2(dy, dx))
      let t: TerrainId
      if (r > R) t = T.Water
      else if (r > R - 1.7) t = T.Sand
      else t = tileHash(tx, ty) > 0.82 ? T.GrassDark : T.Grass
      terrain[idx(tx, ty)] = t
    }
  }

  // 2. Pond, with its own sandy bank.
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const i = idx(tx, ty)
      const d = Math.hypot(tx + 0.5 - POND.x, ty + 0.5 - POND.y)
      if (d < POND.r) terrain[i] = T.Water
      else if (d < POND.r + 0.9 && terrain[i] !== T.Water) terrain[i] = T.Sand
    }
  }

  // 3. Buildings claim their footprint. Force dry ground under and around each
  //    one so a shop can never end up half-submerged by the noise.
  const footprint = new Uint8Array(W * H)
  for (const b of PLACES) {
    for (let ty = b.by - 1; ty <= b.by + b.bh; ty++) {
      for (let tx = b.bx - 1; tx <= b.bx + b.bw; tx++) {
        if (inBounds(tx, ty) && terrain[idx(tx, ty)] === T.Water) terrain[idx(tx, ty)] = T.Grass
      }
    }
    for (let ty = b.by; ty < b.by + b.bh; ty++) {
      for (let tx = b.bx; tx < b.bx + b.bw; tx++) {
        if (inBounds(tx, ty)) {
          blocked[idx(tx, ty)] = 1
          footprint[idx(tx, ty)] = 1
        }
      }
    }
  }

  // Water is impassable. Buildings already claimed their own tiles above.
  for (let i = 0; i < terrain.length; i++) {
    if (terrain[i] === T.Water) blocked[i] = 1
  }

  // Two tiles of clear, dry ground in front of every door. Never carve into
  // another building's footprint — that would punch an unreachable hole in it.
  for (const b of PLACES) {
    const { tx, ty } = doorTileOf(b)
    for (let k = 0; k < 2; k++) {
      if (!inBounds(tx, ty + k)) continue
      const i = idx(tx, ty + k)
      if (footprint[i]) continue
      blocked[i] = 0
      if (terrain[i] === T.Water) terrain[i] = T.Grass
    }
  }

  // 4. Stone plaza.
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      if (isPlaza(tx, ty) && !blocked[idx(tx, ty)]) terrain[idx(tx, ty)] = T.Path
    }
  }

  // 5. Plaza furniture — before path carving, so walkways bend around it.
  //    The fountain is 2×2, anchored on the corner shared by four tiles.
  props.push({ id: `p${pid++}`, type: 'fountain', x: CX + 1, y: CY + 1, blocking: true, v: 0.5 })
  for (const [tx, ty] of [
    [CX, CY],
    [CX + 1, CY],
    [CX, CY + 1],
    [CX + 1, CY + 1],
  ]) {
    blocked[idx(tx, ty)] = 1
  }
  const furniture: [PropType, number, number, boolean, number][] = [
    ['board', 15.5, 20.5, true, 0.2],
    ['bench', 20.5, 19.5, true, 0.1],
    ['bench', 15.5, 15.5, true, 0.9],
    ['stall', 19.5, 14.5, true, 0.4],
    ['stall', 14.5, 16.5, true, 0.7],
    ['planter', 18.5, 20.5, false, 0.3],
    ['planter', 14.5, 19.5, false, 0.6],
    ['sign', 16.5, 13.5, true, 0.5],
    ['lamp', 14.5, 14.5, false, 0.5],
    ['lamp', 20.5, 14.5, false, 0.5],
    ['lamp', 20.5, 20.5, false, 0.5],
    ['lamp', 14.5, 20.5, false, 0.5],
  ]
  for (const [type, x, y, blocking, v] of furniture) {
    const tx = Math.floor(x)
    const ty = Math.floor(y)
    if (!inBounds(tx, ty) || blocked[idx(tx, ty)]) continue
    props.push({ id: `p${pid++}`, type, x, y, blocking, v })
    if (blocking) blocked[idx(tx, ty)] = 1
  }

  // 6. Carve footpaths from the plaza hub out to every door. Every door must be
  //    reachable — a shop nobody can walk to is a layout bug, so say so loudly
  //    rather than shipping a town with a dead building in it.
  const hub = { tx: CX, ty: CY + 3 }
  for (const b of PLACES) {
    const route = findPath(blocked, hub, doorTileOf(b))
    if (!route) {
      const { tx, ty } = doorTileOf(b)
      console.warn(
        `[toktown] "${b.id}" door tile (${tx},${ty}) is unreachable from the plaza — check its footprint against its neighbors.`,
      )
      continue
    }
    for (const i of route) {
      if (!blocked[i]) terrain[i] = T.Path
    }
  }

  // 7. Scatter greenery over the leftover ground.
  const doorZones = PLACES.map(doorTileOf)
  const nearDoor = (tx: number, ty: number) =>
    doorZones.some((d) => Math.abs(d.tx - tx) <= 1 && Math.abs(d.ty - ty) <= 2)

  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const i = idx(tx, ty)
      const t = terrain[i]
      if (blocked[i] || t === T.Path || t === T.Water) continue
      if (nearDoor(tx, ty) || isPlaza(tx, ty)) continue

      // Leave the tiles flanking a walkway open — only flowers there.
      const besidePath = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => inBounds(tx + dx, ty + dy) && terrain[idx(tx + dx, ty + dy)] === T.Path)

      const r = Math.hypot(tx - CX, ty - CY)
      const roll = rng()
      const cx = tx + 0.5
      const cy = ty + 0.5

      if (t === T.Sand) {
        if (roll < 0.05) addProp('rock', cx, cy, true)
        else if (roll < 0.09) addProp('pine', cx, cy, true)
        continue
      }
      if (besidePath) {
        if (roll < 0.18) addProp('flower', cx, cy, false)
        continue
      }
      // Denser woods toward the island's edge.
      const treeChance = r > 9 ? 0.3 : r > 6.5 ? 0.17 : 0.08
      if (roll < treeChance) addProp(r > 10.5 && rng() < 0.45 ? 'pine' : 'tree', cx, cy, true)
      else if (roll < treeChance + 0.06) addProp('bush', cx, cy, true)
      else if (roll < treeChance + 0.15) addProp('flower', cx, cy, false)
      else if (roll < treeChance + 0.17) addProp('rock', cx, cy, true)
    }
  }

  // 8. Shoreline cache for the foam animation.
  const shore: number[] = []
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      if (terrain[idx(tx, ty)] !== T.Water) continue
      const touchesLand = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ].some(([dx, dy]) => {
        const nx = tx + dx
        const ny = ty + dy
        return inBounds(nx, ny) && terrain[idx(nx, ny)] !== T.Water
      })
      if (touchesLand) shore.push(idx(tx, ty))
    }
  }

  const home = PLACES.find((p) => p.id === 'home')!
  const homeDoor = doorTileOf(home)

  return {
    terrain,
    blocked,
    props,
    buildings: PLACES,
    shore: Int32Array.from(shore),
    spawn: { x: homeDoor.tx + 0.5, y: homeDoor.ty + 1.5 },
    hub,
  }
}
