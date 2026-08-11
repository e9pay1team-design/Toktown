import { TW, TH, toScreen } from './iso'
import {
  W,
  H,
  T,
  idx,
  inBounds,
  findPath,
  type Prop,
  type PropType,
  type World,
  type TerrainId,
} from './world'
import {
  drawBuilding,
  drawBubble,
  drawCharacter,
  drawFoam,
  drawGoalMarker,
  drawPlacementCursor,
  drawProp,
  drawRouteOverlay,
  drawTile,
  drawTrail,
  PALETTE,
  type CharacterSkin,
  type Facing,
} from './draw'
import { NPCS, type Npc } from '../data/npcs'
import { doorOf, doorTileOf, PLACE_BY_ID } from '../data/places'
import type { L, Lang } from '../i18n'

/** What the action button is currently pointed at. */
export type InteractTarget =
  | { kind: 'place'; id: string }
  | { kind: 'board' }
  | { kind: 'npc'; id: string }

export interface GameHooks {
  onInteractChange(target: InteractTarget | null): void
  onArrive(placeId: string): void
  /** Fires when the placement cursor moves or its validity flips. */
  onPlacementChange(tile: { tx: number; ty: number; ok: boolean } | null): void
}

interface NpcRuntime {
  def: Npc
  x: number
  y: number
  tx: number
  ty: number
  facing: Facing
  phase: number
  moving: boolean
  /** Seconds until the resident picks a new destination. */
  restUntil: number
  target: { x: number; y: number } | null
  chatterIdx: number
  chatterUntil: number
}

const PLAYER_SPEED = 3.6
const NPC_SPEED = 1.5
const PLAYER_RADIUS = 0.28
const INTERACT_RANGE = 1.5
const JOYSTICK_RADIUS = 62
const TAP_SLOP = 10
/** World render scale. Below 1 to fit more of the town on a narrow screen. */
const ZOOM = 0.86

const PLAYER_SKIN: CharacterSkin = {
  body: '#4fb9a8',
  bodyDark: '#369486',
  fur: '#ffe0c4',
  furDark: '#e8c3a0',
  hair: '#4a3b32',
  ear: 'none',
}

export class Game {
  private ctx: CanvasRenderingContext2D
  private raf = 0
  private lastT = 0
  private time = 0
  private dpr = 1
  private vw = 0
  private vh = 0

  private player = { x: 0, y: 0, facing: 's' as Facing, phase: 0, moving: false }
  private cam = { sx: 0, sy: 0 }
  private npcs: NpcRuntime[] = []

  /** Normalized movement input in screen space, -1..1 on each axis. */
  private move = { x: 0, y: 0 }
  private keys = new Set<string>()
  private stick: { id: number; ox: number; oy: number; t0: number; moved: boolean } | null = null
  private stickView: { ox: number; oy: number; dx: number; dy: number } | null = null

  private placed: Prop[] = []
  private placedBlocked = new Set<number>()
  private nav: { placeId: string; tiles: { tx: number; ty: number }[] } | null = null
  private navFromTile = -1
  private placement: { type: PropType; blocking: boolean } | null = null
  private placementTile: { tx: number; ty: number; ok: boolean } | null = null
  private lastTarget: InteractTarget | null = null
  private forcedHour: number | null = null
  private lang: Lang = 'ko'
  private arrived = new Set<string>()

  constructor(
    private canvas: HTMLCanvasElement,
    private world: World,
    private hooks: GameHooks,
  ) {
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('2D canvas unavailable')
    this.ctx = ctx

    this.player.x = world.spawn.x
    this.player.y = world.spawn.y
    const start = toScreen(this.player.x, this.player.y)
    this.cam.sx = start.sx
    this.cam.sy = start.sy

    this.npcs = NPCS.map((def) => {
      const spot = this.nearestWalkable(Math.floor(def.anchor.x), Math.floor(def.anchor.y))
      return {
        def,
        x: spot.tx + 0.5,
        y: spot.ty + 0.5,
        tx: spot.tx,
        ty: spot.ty,
        facing: 's' as Facing,
        phase: 0,
        moving: false,
        restUntil: 1 + Math.random() * 3,
        target: null,
        chatterIdx: 0,
        chatterUntil: 0,
      }
    })

    this.attach()
    this.resize()
  }

  // ------------------------------------------------------------ lifecycle

  start(): void {
    if (this.raf) return
    this.lastT = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastT) / 1000)
      this.lastT = now
      this.time += dt
      this.update(dt)
      this.render()
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    this.detach()
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect()
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.vw = Math.max(1, rect.width)
    this.vh = Math.max(1, rect.height)
    this.canvas.width = Math.round(this.vw * this.dpr)
    this.canvas.height = Math.round(this.vh * this.dpr)
  }

  // ------------------------------------------------------------ public API

  setLang(lang: Lang): void {
    this.lang = lang
  }

  setPlaced(props: Prop[]): void {
    this.placed = props
    this.placedBlocked = new Set(
      props.filter((p) => p.blocking).map((p) => idx(Math.floor(p.x), Math.floor(p.y))),
    )
    this.navFromTile = -1
  }

  setNav(placeId: string | null): void {
    if (!placeId) {
      this.nav = null
      this.navFromTile = -1
      return
    }
    this.nav = { placeId, tiles: [] }
    this.navFromTile = -1
    this.arrived.delete(placeId)
    this.recomputeNav()
  }

  setPlacement(type: PropType | null, blocking = false): void {
    this.placement = type ? { type, blocking } : null
    if (!type) {
      this.placementTile = null
      this.hooks.onPlacementChange(null)
    }
  }

  setForcedHour(hour: number | null): void {
    this.forcedHour = hour
  }

  /** Current placement target, or null when not in placement mode. */
  getPlacementTile(): { tx: number; ty: number; ok: boolean } | null {
    return this.placementTile
  }

  getPlayerTile(): { tx: number; ty: number } {
    return { tx: Math.floor(this.player.x), ty: Math.floor(this.player.y) }
  }

  /** Drop the player back on their doorstep. */
  goHome(): void {
    this.player.x = this.world.spawn.x
    this.player.y = this.world.spawn.y
    const s = toScreen(this.player.x, this.player.y)
    this.cam.sx = s.sx
    this.cam.sy = s.sy
    this.navFromTile = -1
  }

  // ------------------------------------------------------------ collision

  private solid(tx: number, ty: number): boolean {
    if (!inBounds(tx, ty)) return true
    const i = idx(tx, ty)
    return this.world.blocked[i] === 1 || this.placedBlocked.has(i)
  }

  private canStand(x: number, y: number): boolean {
    const r = PLAYER_RADIUS
    return (
      !this.solid(Math.floor(x - r), Math.floor(y - r)) &&
      !this.solid(Math.floor(x + r), Math.floor(y - r)) &&
      !this.solid(Math.floor(x - r), Math.floor(y + r)) &&
      !this.solid(Math.floor(x + r), Math.floor(y + r))
    )
  }

  private nearestWalkable(tx: number, ty: number): { tx: number; ty: number } {
    if (!this.solid(tx, ty)) return { tx, ty }
    for (let r = 1; r < 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue
          if (!this.solid(tx + dx, ty + dy)) return { tx: tx + dx, ty: ty + dy }
        }
      }
    }
    return { tx, ty }
  }

  // ------------------------------------------------------------ input

  private attach(): void {
    this.canvas.addEventListener('pointerdown', this.onDown)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    window.addEventListener('keydown', this.onKey)
    window.addEventListener('keyup', this.onKeyUp)
  }

  private detach(): void {
    this.canvas.removeEventListener('pointerdown', this.onDown)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    window.removeEventListener('keydown', this.onKey)
    window.removeEventListener('keyup', this.onKeyUp)
  }

  private onDown = (e: PointerEvent) => {
    if (this.stick) return
    const rect = this.canvas.getBoundingClientRect()
    this.stick = {
      id: e.pointerId,
      ox: e.clientX - rect.left,
      oy: e.clientY - rect.top,
      t0: performance.now(),
      moved: false,
    }
    this.stickView = { ox: this.stick.ox, oy: this.stick.oy, dx: 0, dy: 0 }
  }

  private onMove = (e: PointerEvent) => {
    if (!this.stick || e.pointerId !== this.stick.id) return
    const rect = this.canvas.getBoundingClientRect()
    const dx = e.clientX - rect.left - this.stick.ox
    const dy = e.clientY - rect.top - this.stick.oy
    const len = Math.hypot(dx, dy)
    if (len > TAP_SLOP) this.stick.moved = true
    const clamped = Math.min(len, JOYSTICK_RADIUS)
    const nx = len > 0.001 ? (dx / len) * (clamped / JOYSTICK_RADIUS) : 0
    const ny = len > 0.001 ? (dy / len) * (clamped / JOYSTICK_RADIUS) : 0
    // Small deadzone so a resting thumb does not drift.
    const mag = Math.hypot(nx, ny)
    if (mag < 0.16) {
      this.move.x = 0
      this.move.y = 0
    } else {
      this.move.x = nx
      this.move.y = ny
    }
    this.stickView = {
      ox: this.stick.ox,
      oy: this.stick.oy,
      dx: len > 0.001 ? (dx / len) * clamped : 0,
      dy: len > 0.001 ? (dy / len) * clamped : 0,
    }
  }

  private onUp = (e: PointerEvent) => {
    if (!this.stick || e.pointerId !== this.stick.id) return
    this.stick = null
    this.stickView = null
    this.move.x = 0
    this.move.y = 0
  }

  private onKey = (e: KeyboardEvent) => {
    this.keys.add(e.key.toLowerCase())
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase())
  }

  /** The on-screen joystick, for the HUD to draw. */
  getStickView(): { ox: number; oy: number; dx: number; dy: number } | null {
    return this.stickView
  }

  // ------------------------------------------------------------ update

  private update(dt: number): void {
    // Keyboard falls back into the same screen-space vector as the joystick.
    let mx = this.move.x
    let my = this.move.y
    const k = this.keys
    if (k.has('arrowleft') || k.has('a')) mx -= 1
    if (k.has('arrowright') || k.has('d')) mx += 1
    if (k.has('arrowup') || k.has('w')) my -= 1
    if (k.has('arrowdown') || k.has('s')) my += 1
    const mag = Math.hypot(mx, my)
    if (mag > 1) {
      mx /= mag
      my /= mag
    }

    const moving = Math.hypot(mx, my) > 0.05
    this.player.moving = moving

    if (moving) {
      // Screen-space drag → world direction, so dragging "up" walks north.
      const a = mx / (TW / 2)
      const b = my / (TH / 2)
      let dx = (b + a) / 2
      let dy = (b - a) / 2
      const dlen = Math.hypot(dx, dy)
      if (dlen > 0.0001) {
        dx /= dlen
        dy /= dlen
      }
      const step = PLAYER_SPEED * dt * Math.min(1, Math.hypot(mx, my))
      const nx = this.player.x + dx * step
      const ny = this.player.y + dy * step
      // Axis-separated so sliding along a wall still feels smooth.
      if (this.canStand(nx, this.player.y)) this.player.x = nx
      if (this.canStand(this.player.x, ny)) this.player.y = ny
      this.player.facing = facingFromWorldDelta(dx, dy)
      this.player.phase += dt * 11
    } else {
      this.player.phase = 0
    }

    // Camera easing.
    const goal = toScreen(this.player.x, this.player.y)
    const ease = 1 - Math.pow(0.0015, dt)
    this.cam.sx += (goal.sx - this.cam.sx) * ease
    this.cam.sy += (goal.sy - this.cam.sy) * ease

    this.updateNpcs(dt)
    this.recomputeNav()
    this.updateInteract()
    this.updatePlacement()
  }

  private updateNpcs(dt: number): void {
    for (const n of this.npcs) {
      n.restUntil -= dt
      if (!n.target && n.restUntil <= 0) {
        const a = n.def.anchor
        for (let attempt = 0; attempt < 8; attempt++) {
          const tx = Math.floor(a.x + (Math.random() * 2 - 1) * n.def.radius)
          const ty = Math.floor(a.y + (Math.random() * 2 - 1) * n.def.radius)
          if (!this.solid(tx, ty)) {
            n.target = { x: tx + 0.5, y: ty + 0.5 }
            break
          }
        }
        n.restUntil = 2 + Math.random() * 4
      }

      if (n.target) {
        const dx = n.target.x - n.x
        const dy = n.target.y - n.y
        const d = Math.hypot(dx, dy)
        if (d < 0.08) {
          n.target = null
          n.moving = false
          n.phase = 0
        } else {
          const step = Math.min(d, NPC_SPEED * dt)
          const ux = dx / d
          const uy = dy / d
          const nx = n.x + ux * step
          const ny = n.y + uy * step
          const blockedX = this.solid(Math.floor(nx), Math.floor(n.y))
          const blockedY = this.solid(Math.floor(n.x), Math.floor(ny))
          if (!blockedX) n.x = nx
          if (!blockedY) n.y = ny
          if (blockedX && blockedY) n.target = null
          n.moving = true
          n.phase += dt * 9
          n.facing = facingFromWorldDelta(ux, uy)
        }
      } else {
        n.moving = false
      }
      n.tx = Math.floor(n.x)
      n.ty = Math.floor(n.y)

      // Rotate the idle chatter line.
      if (this.time > n.chatterUntil) {
        n.chatterIdx = (n.chatterIdx + 1) % n.def.chatter.length
        n.chatterUntil = this.time + 5 + Math.random() * 4
      }
    }
  }

  private recomputeNav(): void {
    if (!this.nav) return
    const place = PLACE_BY_ID[this.nav.placeId]
    if (!place) return
    const from = this.getPlayerTile()
    const fromIdx = idx(from.tx, from.ty)
    if (fromIdx === this.navFromTile) return
    this.navFromTile = fromIdx

    const route = findPath(this.world.blocked, from, doorTileOf(place), this.placedBlocked)
    this.nav.tiles = route
      ? route.map((i) => ({ tx: i % W, ty: Math.floor(i / W) }))
      : []

    const door = doorOf(place)
    if (Math.hypot(door.x - this.player.x, door.y - this.player.y) < 1.4) {
      if (!this.arrived.has(place.id)) {
        this.arrived.add(place.id)
        this.hooks.onArrive(place.id)
      }
    }
  }

  /** How many route tiles remain, for the guidance banner. */
  getNavRemaining(): number | null {
    return this.nav ? Math.max(0, this.nav.tiles.length - 1) : null
  }

  getNavPlaceId(): string | null {
    return this.nav?.placeId ?? null
  }

  private updateInteract(): void {
    let best: InteractTarget | null = null
    let bestD = INTERACT_RANGE

    for (const b of this.world.buildings) {
      const d = doorOf(b)
      const dist = Math.hypot(d.x - this.player.x, d.y - this.player.y)
      if (dist < bestD) {
        bestD = dist
        best = { kind: 'place', id: b.id }
      }
    }
    for (const p of this.world.props) {
      if (p.type !== 'board') continue
      const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y + 0.6)
      if (dist < bestD) {
        bestD = dist
        best = { kind: 'board' }
      }
    }
    for (const n of this.npcs) {
      const dist = Math.hypot(n.x - this.player.x, n.y - this.player.y)
      if (dist < bestD) {
        bestD = dist
        best = { kind: 'npc', id: n.def.id }
      }
    }

    if (targetKey(best) !== targetKey(this.lastTarget)) {
      this.lastTarget = best
      this.hooks.onInteractChange(best)
    }
  }

  /**
   * Can this tile take the held item? Decorations may sit on a walkway, but
   * anything solid may not — a blocking prop dropped on a footpath could sever
   * the route to a shop.
   */
  private canPlaceAt(cx: number, cy: number): boolean {
    if (!this.placement || !inBounds(cx, cy)) return false
    const terrain = this.world.terrain[idx(cx, cy)] as TerrainId
    if (terrain === T.Water) return false
    if (this.solid(cx, cy)) return false
    if (this.placement.blocking && terrain === T.Path) return false
    return !this.placed.some((p) => Math.floor(p.x) === cx && Math.floor(p.y) === cy)
  }

  /**
   * Placement cursor prefers the tile the player faces, then falls back through
   * their own tile and the remaining neighbors. Without the fallback the button
   * sits dead whenever you happen to face a tree, which reads as a broken flow.
   */
  private updatePlacement(): void {
    if (!this.placement) return
    const { tx, ty } = this.getPlayerTile()
    const facing: Record<Facing, [number, number]> = {
      e: [1, 0],
      w: [-1, 0],
      s: [0, 1],
      n: [0, -1],
    }
    const [fx, fy] = facing[this.player.facing]
    const candidates: [number, number][] = [
      [tx + fx, ty + fy],
      [tx, ty],
      [tx + 1, ty],
      [tx - 1, ty],
      [tx, ty + 1],
      [tx, ty - 1],
    ]
    let cx = tx + fx
    let cy = ty + fy
    let ok = false
    for (const [px, py] of candidates) {
      if (this.canPlaceAt(px, py)) {
        cx = px
        cy = py
        ok = true
        break
      }
    }

    const prev = this.placementTile
    if (!prev || prev.tx !== cx || prev.ty !== cy || prev.ok !== ok) {
      this.placementTile = { tx: cx, ty: cy, ok }
      this.hooks.onPlacementChange(this.placementTile)
    }
  }

  // ------------------------------------------------------------ render

  private nightFactor(): number {
    const h = this.forcedHour ?? new Date().getHours() + new Date().getMinutes() / 60
    if (h >= 20 || h < 5) return 1
    if (h >= 18) return (h - 18) / 2
    if (h < 7) return 1 - (h - 5) / 2
    return 0
  }

  private render(): void {
    const ctx = this.ctx
    const night = this.nightFactor()

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.fillStyle = PALETTE.waterDeep
    ctx.fillRect(0, 0, this.vw, this.vh)

    // Camera anchor: the player sits slightly below center so more of the town
    // ahead is visible on a tall portrait screen.
    const anchorX = this.vw / 2
    const anchorY = this.vh * 0.56
    const applyCamera = () => {
      ctx.translate(anchorX, anchorY)
      ctx.scale(ZOOM, ZOOM)
      ctx.translate(-this.cam.sx, -this.cam.sy)
    }
    ctx.save()
    applyCamera()

    const visible = (sx: number, sy: number, pad = 120) => {
      const vx = (sx - this.cam.sx) * ZOOM + anchorX
      const vy = (sy - this.cam.sy) * ZOOM + anchorY
      return vx > -pad && vx < this.vw + pad && vy > -pad * 2 && vy < this.vh + pad
    }

    // Ground.
    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        const { sx, sy } = toScreen(tx + 0.5, ty + 0.5)
        if (!visible(sx, sy)) continue
        drawTile(ctx, tx, ty, this.world.terrain[idx(tx, ty)] as TerrainId, this.time)
      }
    }
    for (let i = 0; i < this.world.shore.length; i++) {
      const t = this.world.shore[i]
      const tx = t % W
      const ty = Math.floor(t / W)
      const { sx, sy } = toScreen(tx + 0.5, ty + 0.5)
      if (!visible(sx, sy)) continue
      drawFoam(ctx, tx, ty, this.time)
    }

    // Ground overlays: wayfinding trail, then the placement cursor.
    if (this.nav && this.nav.tiles.length > 1) {
      drawTrail(ctx, this.nav.tiles, this.time)
      const last = this.nav.tiles[this.nav.tiles.length - 1]
      drawGoalMarker(ctx, last.tx, last.ty, this.time)
    }
    if (this.placement && this.placementTile) {
      drawPlacementCursor(
        ctx,
        this.placementTile.tx,
        this.placementTile.ty,
        this.placementTile.ok,
        this.time,
      )
    }

    // Depth-sorted pass over everything that stands up off the ground.
    type Item = { d: number; draw: () => void }
    const items: Item[] = []

    for (const b of this.world.buildings) {
      const front = toScreen(b.bx + b.bw, b.by + b.bh)
      if (!visible(front.sx, front.sy, 220)) continue
      const door = doorOf(b)
      const dist = Math.hypot(door.x - this.player.x, door.y - this.player.y)
      const focus = clamp01(1 - (dist - INTERACT_RANGE) / 3.5)
      const label = localized(b.name, this.lang)
      items.push({
        d: b.bx + b.bw + b.by + b.bh,
        draw: () => drawBuilding(ctx, b, { focus, label, time: this.time }),
      })
    }

    const allProps = this.placed.length ? this.world.props.concat(this.placed) : this.world.props
    for (const p of allProps) {
      const { sx, sy } = toScreen(p.x, p.y)
      if (!visible(sx, sy, 160)) continue
      items.push({ d: this.entityDepth(p.x, p.y), draw: () => drawProp(ctx, p, this.time) })
    }

    for (const n of this.npcs) {
      const { sx, sy } = toScreen(n.x, n.y)
      if (!visible(sx, sy, 160)) continue
      const near = Math.hypot(n.x - this.player.x, n.y - this.player.y) < 4.5
      items.push({
        d: this.entityDepth(n.x, n.y),
        draw: () => {
          drawCharacter(ctx, n.x, n.y, {
            facing: n.facing,
            phase: n.phase,
            moving: n.moving,
            skin: n.def.skin,
            scale: 0.94,
          })
          if (near) {
            drawBubble(ctx, n.x, n.y, localized(n.def.chatter[n.chatterIdx], this.lang), this.time)
          }
        },
      })
    }

    items.push({
      d: this.entityDepth(this.player.x, this.player.y) + 0.001,
      draw: () =>
        drawCharacter(ctx, this.player.x, this.player.y, {
          facing: this.player.facing,
          phase: this.player.phase,
          moving: this.player.moving,
          skin: PLAYER_SKIN,
        }),
    })

    items.sort((a, b) => a.d - b.d)
    for (const it of items) it.draw()

    // Route overlay goes last inside the camera pass, above the buildings.
    if (this.nav && this.nav.tiles.length > 1) {
      drawRouteOverlay(ctx, this.nav.tiles, this.time)
    }

    ctx.restore()

    // Night pass: flat tint, then additive lamp glows. The glows are additive,
    // so they have to stay modest — overlapping pools of light will otherwise
    // add the tint straight back out and the plaza reads as broad daylight.
    if (night > 0.01) {
      ctx.fillStyle = `rgba(22,31,74,${0.55 * night})`
      ctx.fillRect(0, 0, this.vw, this.vh)
      ctx.save()
      applyCamera()
      ctx.globalCompositeOperation = 'lighter'
      const R = 92
      for (const p of allProps) {
        if (p.type !== 'lamp' && p.type !== 'lantern') continue
        const { sx, sy } = toScreen(p.x, p.y)
        if (!visible(sx, sy)) continue
        const cy = sy - (p.type === 'lamp' ? 50 : 42)
        const g = ctx.createRadialGradient(sx, cy, 2, sx, cy, R)
        g.addColorStop(0, `rgba(255,208,132,${0.34 * night})`)
        g.addColorStop(0.45, `rgba(255,196,118,${0.1 * night})`)
        g.addColorStop(1, 'rgba(255,196,118,0)')
        ctx.fillStyle = g
        ctx.fillRect(sx - R, cy - R, R * 2, R * 2)
      }
      ctx.restore()
    }

    // Vignette, to focus the eye on the middle of the phone screen.
    const vg = ctx.createRadialGradient(
      this.vw / 2,
      this.vh / 2,
      Math.min(this.vw, this.vh) * 0.42,
      this.vw / 2,
      this.vh / 2,
      Math.max(this.vw, this.vh) * 0.78,
    )
    vg.addColorStop(0, 'rgba(0,0,0,0)')
    vg.addColorStop(1, 'rgba(20,30,20,0.28)')
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, this.vw, this.vh)

    // Floating joystick: it appears wherever the thumb lands, so there is no
    // fixed control to reach for on a tall phone screen.
    const sv = this.stickView
    if (sv) {
      ctx.beginPath()
      ctx.arc(sv.ox, sv.oy, JOYSTICK_RADIUS, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(sv.ox + sv.dx, sv.oy + sv.dy, 25, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.72)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(90,80,70,0.35)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
  }

  /**
   * Painter's-order depth for a point. A single scalar cannot order a point
   * against a multi-tile box correctly, so when the point sits in front of a
   * building (past its +x or +y face) we lift it above that building's key.
   * Points behind keep their own key and stay correctly occluded.
   */
  private entityDepth(x: number, y: number): number {
    let d = x + y
    for (const b of this.world.buildings) {
      const bx1 = b.bx + b.bw
      const by1 = b.by + b.bh
      const bd = bx1 + by1
      if (bd >= d && (x > bx1 || y > by1)) d = bd + 0.01
    }
    return d
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function localized(text: L, lang: Lang): string {
  return text[lang]
}

/** Pick a facing from a world-space direction, judged in screen space. */
function facingFromWorldDelta(dx: number, dy: number): Facing {
  const sx = (dx - dy) * (TW / 2)
  const sy = (dx + dy) * (TH / 2)
  if (Math.abs(sx) > Math.abs(sy) * 2) return sx > 0 ? 'e' : 'w'
  return sy > 0 ? 's' : 'n'
}

function targetKey(t: InteractTarget | null): string {
  if (!t) return ''
  return t.kind === 'board' ? 'board' : `${t.kind}:${t.id}`
}
