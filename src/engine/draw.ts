import { TW, TH, toScreen, tilePath, footprintPath, type Screen } from './iso'
import { T, tileHash, type Prop, type TerrainId } from './world'
import type { Place } from '../data/places'

/**
 * Every pixel in the town is drawn from code — there are no image assets. That
 * keeps the prototype a single `npm run dev` away from running and makes the
 * whole art direction tunable from the palette below.
 */

export const PALETTE = {
  grass: '#8ed071',
  grassAlt: '#84c766',
  grassDark: '#77bd5c',
  grassBlade: '#6fae52',
  sand: '#f2e2b6',
  sandAlt: '#e9d6a5',
  sandDot: '#dcc68f',
  path: '#f0e7d6',
  pathAlt: '#e6dbc5',
  pathJoint: '#d8cbb1',
  water: '#5bbfe3',
  waterDeep: '#3f9fc8',
  waterLight: '#8ad6ef',
  foam: '#e8f9ff',
  trunk: '#a9724a',
  trunkDark: '#8b5a37',
  leaf: '#57ab5c',
  leafDark: '#3f8c48',
  leafLight: '#74c274',
  pine: '#3f8f62',
  pineDark: '#2f7550',
  rock: '#b9bec7',
  rockDark: '#98a0ab',
  ink: '#4a3b32',
  paper: '#fffdf7',
} as const

const UI_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif'

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
}

function shadow(ctx: CanvasRenderingContext2D, sx: number, sy: number, rx: number, alpha = 0.16): void {
  ctx.fillStyle = `rgba(40,50,35,${alpha})`
  ellipse(ctx, sx, sy, rx, rx * 0.45)
  ctx.fill()
}

// ---------------------------------------------------------------- terrain

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  t: TerrainId,
  time: number,
): void {
  const cx = tx + 0.5
  const cy = ty + 0.5
  const h = tileHash(tx, ty)

  if (t === T.Water) {
    // Two overlapping swells plus a per-tile hash offset — without the hash the
    // tones line up into a hard chevron lattice that reads as wallpaper.
    const wave =
      Math.sin(time * 1.2 + (tx + ty) * 0.42 + h * 1.6) +
      0.6 * Math.sin(time * 0.72 - (tx - ty) * 0.31)
    tilePath(ctx, cx, cy)
    ctx.fillStyle = wave > 0.6 ? PALETTE.waterLight : wave > -0.2 ? PALETTE.water : PALETTE.waterDeep
    ctx.fill()
    if (wave > 1.15) {
      const { sx, sy } = toScreen(cx, cy)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ellipse(ctx, sx, sy, TW * 0.2, TH * 0.14)
      ctx.fill()
    }
    return
  }

  tilePath(ctx, cx, cy)
  if (t === T.Sand) ctx.fillStyle = h > 0.5 ? PALETTE.sand : PALETTE.sandAlt
  else if (t === T.Path) ctx.fillStyle = h > 0.5 ? PALETTE.path : PALETTE.pathAlt
  else if (t === T.GrassDark) ctx.fillStyle = PALETTE.grassDark
  else ctx.fillStyle = h > 0.5 ? PALETTE.grass : PALETTE.grassAlt
  ctx.fill()

  const { sx, sy } = toScreen(cx, cy)
  if (t === T.Path) {
    // Cobble joints: a thin inset diamond reads as a stone edge.
    ctx.strokeStyle = PALETTE.pathJoint
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(sx, sy - TH * 0.34)
    ctx.lineTo(sx + TW * 0.34, sy)
    ctx.lineTo(sx, sy + TH * 0.34)
    ctx.lineTo(sx - TW * 0.34, sy)
    ctx.closePath()
    ctx.stroke()
  } else if (t === T.Sand) {
    if (h > 0.72) {
      ctx.fillStyle = PALETTE.sandDot
      ctx.fillRect(sx - 5 + h * 8, sy - 1, 2, 2)
      ctx.fillRect(sx + 2 - h * 5, sy + 3, 2, 2)
    }
  } else if (h > 0.66) {
    // Grass blades.
    ctx.strokeStyle = PALETTE.grassBlade
    ctx.lineWidth = 1.4
    const bx = sx - 8 + h * 16
    ctx.beginPath()
    ctx.moveTo(bx, sy + 3)
    ctx.lineTo(bx - 1.5, sy - 2)
    ctx.moveTo(bx + 4, sy + 4)
    ctx.lineTo(bx + 5, sy - 1)
    ctx.stroke()
  }
}

export function drawFoam(ctx: CanvasRenderingContext2D, tx: number, ty: number, time: number): void {
  const cx = tx + 0.5
  const cy = ty + 0.5
  const pulse = (Math.sin(time * 1.9 + (tx - ty) * 0.7) + 1) / 2
  ctx.globalAlpha = 0.12 + pulse * 0.26
  tilePath(ctx, cx, cy, -2 - pulse * 4)
  ctx.strokeStyle = PALETTE.foam
  ctx.lineWidth = 1.8
  ctx.stroke()
  ctx.globalAlpha = 1
}

// ---------------------------------------------------------------- buildings

const WALL_H = 50
const ROOF_T = 10
const OVERHANG = 0.16

function facePoint(p0: Screen, p1: Screen, u: number, v: number): { x: number; y: number } {
  return { x: p0.sx + (p1.sx - p0.sx) * u, y: p0.sy + (p1.sy - p0.sy) * u - v }
}

function faceQuad(
  ctx: CanvasRenderingContext2D,
  p0: Screen,
  p1: Screen,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
): void {
  const a = facePoint(p0, p1, u0, v0)
  const b = facePoint(p0, p1, u1, v0)
  const c = facePoint(p0, p1, u1, v1)
  const d = facePoint(p0, p1, u0, v1)
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.lineTo(c.x, c.y)
  ctx.lineTo(d.x, d.y)
  ctx.closePath()
}

export interface BuildingDrawOpts {
  /** 0..1 — how lit the nameplate is (ramps up as the player approaches). */
  focus: number
  label: string
  time: number
}

export function drawBuilding(ctx: CanvasRenderingContext2D, p: Place, opts: BuildingDrawOpts): void {
  const x0 = p.bx
  const y0 = p.by
  const x1 = p.bx + p.bw
  const y1 = p.by + p.bh
  const B = toScreen(x1, y0)
  const C = toScreen(x1, y1)
  const D = toScreen(x0, y1)
  const s = p.skin

  // Ground shadow, nudged away from the light.
  ctx.save()
  ctx.translate(3, 4)
  footprintPath(ctx, x0, y0, x1, y1)
  ctx.fillStyle = 'rgba(40,50,35,0.18)'
  ctx.fill()
  ctx.restore()

  // Left face (the +y wall) catches more light than the right (+x) wall.
  faceQuad(ctx, D, C, 0, 1, 0, WALL_H)
  ctx.fillStyle = s.wall
  ctx.fill()
  faceQuad(ctx, C, B, 0, 1, 0, WALL_H)
  ctx.fillStyle = s.wallShade
  ctx.fill()

  // Door, centered on the left face.
  const dw = Math.min(0.42, 1.1 / p.bw)
  faceQuad(ctx, D, C, 0.5 - dw / 2, 0.5 + dw / 2, 0, 34)
  ctx.fillStyle = s.accent
  ctx.fill()
  faceQuad(ctx, D, C, 0.5 - dw / 2 + 0.03, 0.5 + dw / 2 - 0.03, 3, 31)
  ctx.fillStyle = 'rgba(255,255,255,0.22)'
  ctx.fill()

  // Awning stripes above the door.
  const stripes = 4
  for (let i = 0; i < stripes; i++) {
    const u0 = 0.5 - dw / 2 - 0.05 + (i * (dw + 0.1)) / stripes
    const u1 = u0 + (dw + 0.1) / stripes
    faceQuad(ctx, D, C, u0, u1, 36, 45)
    ctx.fillStyle = i % 2 === 0 ? s.roof : PALETTE.paper
    ctx.fill()
  }

  // Windows on the right face.
  for (let i = 0; i < Math.max(1, p.bh - 1); i++) {
    const u0 = 0.22 + i * 0.34
    faceQuad(ctx, C, B, u0, u0 + 0.2, 16, 36)
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.fill()
    faceQuad(ctx, C, B, u0, u0 + 0.2, 16, 36)
    ctx.strokeStyle = s.accent
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Roof: an overhanging slab. Sides first, then the top face.
  const rx0 = x0 - OVERHANG
  const ry0 = y0 - OVERHANG
  const rx1 = x1 + OVERHANG
  const ry1 = y1 + OVERHANG
  const RB = toScreen(rx1, ry0)
  const RC = toScreen(rx1, ry1)
  const RD = toScreen(rx0, ry1)
  faceQuad(ctx, RD, RC, 0, 1, WALL_H, WALL_H + ROOF_T)
  ctx.fillStyle = s.roofShade
  ctx.fill()
  faceQuad(ctx, RC, RB, 0, 1, WALL_H, WALL_H + ROOF_T)
  ctx.fillStyle = s.roofShade
  ctx.fill()
  footprintPath(ctx, rx0, ry0, rx1, ry1, WALL_H + ROOF_T)
  ctx.fillStyle = s.roof
  ctx.fill()
  // Ridge highlight down the middle of the roof.
  const mid0 = toScreen((rx0 + rx1) / 2, ry0)
  const mid1 = toScreen((rx0 + rx1) / 2, ry1)
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(mid0.sx, mid0.sy - WALL_H - ROOF_T)
  ctx.lineTo(mid1.sx, mid1.sy - WALL_H - ROOF_T)
  ctx.stroke()

  // Chimney for the house, a rooftop sign box for everything else.
  const top = toScreen((x0 + x1) / 2, (y0 + y1) / 2)
  if (p.kind === 'home') {
    ctx.fillStyle = s.accent
    ctx.fillRect(top.sx + 12, top.sy - WALL_H - ROOF_T - 22, 11, 22)
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.fillRect(top.sx + 12, top.sy - WALL_H - ROOF_T - 22, 11, 4)
  }

  // Hanging sign beside the door, with the venue's emoji.
  const signAnchor = facePoint(D, C, 0.5 + dw / 2 + 0.12, 30)
  ctx.strokeStyle = s.accent
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(signAnchor.x, signAnchor.y - 6)
  ctx.lineTo(signAnchor.x, signAnchor.y - 14)
  ctx.stroke()
  ctx.fillStyle = PALETTE.paper
  roundRect(ctx, signAnchor.x - 11, signAnchor.y - 6, 22, 20, 5)
  ctx.fill()
  ctx.strokeStyle = s.accent
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.font = `12px ${UI_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(p.emoji, signAnchor.x, signAnchor.y + 5)

  // Floating nameplate. Subtle from afar, solid when you are close enough to
  // interact — it doubles as the "you can enter this" affordance.
  const plateY = top.sy - WALL_H - ROOF_T - 26 + Math.sin(opts.time * 1.6) * 1.5
  drawNameplate(ctx, top.sx, plateY, opts.label, {
    alpha: 0.45 + opts.focus * 0.55,
    accent: s.accent,
    scale: 1 + opts.focus * 0.08,
  })
}

export function drawNameplate(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  text: string,
  opts: { alpha: number; accent: string; scale?: number },
): void {
  const scale = opts.scale ?? 1
  ctx.save()
  ctx.translate(sx, sy)
  ctx.scale(scale, scale)
  ctx.globalAlpha = opts.alpha
  ctx.font = `700 12px ${UI_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const w = ctx.measureText(text).width + 18
  ctx.fillStyle = 'rgba(255,253,247,0.94)'
  roundRect(ctx, -w / 2, -11, w, 22, 11)
  ctx.fill()
  ctx.strokeStyle = opts.accent
  ctx.lineWidth = 1.5
  ctx.stroke()
  // Little pointer down toward the building.
  ctx.beginPath()
  ctx.moveTo(-4, 10)
  ctx.lineTo(4, 10)
  ctx.lineTo(0, 16)
  ctx.closePath()
  ctx.fillStyle = 'rgba(255,253,247,0.94)'
  ctx.fill()
  ctx.fillStyle = PALETTE.ink
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

// ---------------------------------------------------------------- props

const FLOWER_COLORS = ['#f2698c', '#ffd166', '#ffffff', '#c79bf0', '#ff9a6b']

export function drawProp(ctx: CanvasRenderingContext2D, p: Prop, time: number): void {
  const { sx, sy } = toScreen(p.x, p.y)
  switch (p.type) {
    case 'tree': {
      const scale = 0.85 + p.v * 0.3
      const sway = Math.sin(time * 1.1 + p.v * 9) * 2
      shadow(ctx, sx, sy + 2, 15 * scale)
      ctx.fillStyle = PALETTE.trunkDark
      ctx.beginPath()
      ctx.moveTo(sx - 4 * scale, sy)
      ctx.lineTo(sx + 4 * scale, sy)
      ctx.lineTo(sx + 2.5 * scale, sy - 26 * scale)
      ctx.lineTo(sx - 2.5 * scale, sy - 26 * scale)
      ctx.closePath()
      ctx.fill()
      const cy = sy - 34 * scale
      ctx.fillStyle = PALETTE.leafDark
      ellipse(ctx, sx + sway, cy + 4 * scale, 20 * scale, 16 * scale)
      ctx.fill()
      ctx.fillStyle = PALETTE.leaf
      ellipse(ctx, sx - 7 * scale + sway, cy, 14 * scale, 12 * scale)
      ctx.fill()
      ellipse(ctx, sx + 8 * scale + sway, cy + 1 * scale, 13 * scale, 11 * scale)
      ctx.fill()
      ctx.fillStyle = PALETTE.leafLight
      ellipse(ctx, sx - 2 * scale + sway, cy - 8 * scale, 12 * scale, 9 * scale)
      ctx.fill()
      if (p.v > 0.68) {
        ctx.fillStyle = '#f2685f'
        ellipse(ctx, sx + 11 * scale + sway, cy + 8 * scale, 3.2, 3.2)
        ctx.fill()
        ellipse(ctx, sx - 10 * scale + sway, cy + 5 * scale, 3.2, 3.2)
        ctx.fill()
      }
      return
    }
    case 'pine': {
      const scale = 0.85 + p.v * 0.35
      const sway = Math.sin(time * 0.9 + p.v * 7) * 1.4
      shadow(ctx, sx, sy + 2, 12 * scale)
      ctx.fillStyle = PALETTE.trunkDark
      ctx.fillRect(sx - 3 * scale, sy - 14 * scale, 6 * scale, 14 * scale)
      for (let i = 0; i < 3; i++) {
        const w = (20 - i * 4.5) * scale
        const yb = sy - 12 * scale - i * 13 * scale
        ctx.fillStyle = i === 2 ? PALETTE.pine : PALETTE.pineDark
        ctx.beginPath()
        ctx.moveTo(sx + sway * (i * 0.4), yb - 20 * scale)
        ctx.lineTo(sx + w, yb)
        ctx.lineTo(sx - w, yb)
        ctx.closePath()
        ctx.fill()
      }
      return
    }
    case 'bush': {
      const scale = 0.8 + p.v * 0.4
      shadow(ctx, sx, sy + 1, 12 * scale)
      ctx.fillStyle = PALETTE.leafDark
      ellipse(ctx, sx, sy - 5 * scale, 14 * scale, 10 * scale)
      ctx.fill()
      ctx.fillStyle = PALETTE.leaf
      ellipse(ctx, sx - 4 * scale, sy - 9 * scale, 9 * scale, 7 * scale)
      ctx.fill()
      ellipse(ctx, sx + 5 * scale, sy - 8 * scale, 8 * scale, 6 * scale)
      ctx.fill()
      return
    }
    case 'flower': {
      const color = FLOWER_COLORS[Math.floor(p.v * FLOWER_COLORS.length) % FLOWER_COLORS.length]
      const n = 1 + Math.floor(p.v * 3)
      for (let i = 0; i < n; i++) {
        const ox = (i - (n - 1) / 2) * 11
        const oy = ((i % 2) - 0.5) * 6
        const bob = Math.sin(time * 2 + p.v * 8 + i) * 0.8
        ctx.strokeStyle = PALETTE.grassBlade
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(sx + ox, sy + oy)
        ctx.lineTo(sx + ox + bob, sy + oy - 8)
        ctx.stroke()
        ctx.fillStyle = color
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2
          ellipse(ctx, sx + ox + bob + Math.cos(a) * 3, sy + oy - 9 + Math.sin(a) * 3, 2.6, 2.6)
          ctx.fill()
        }
        ctx.fillStyle = '#ffe680'
        ellipse(ctx, sx + ox + bob, sy + oy - 9, 1.8, 1.8)
        ctx.fill()
      }
      return
    }
    case 'rock': {
      const scale = 0.8 + p.v * 0.5
      shadow(ctx, sx, sy + 1, 11 * scale)
      ctx.fillStyle = PALETTE.rockDark
      ctx.beginPath()
      ctx.moveTo(sx - 12 * scale, sy)
      ctx.lineTo(sx - 7 * scale, sy - 11 * scale)
      ctx.lineTo(sx + 4 * scale, sy - 13 * scale)
      ctx.lineTo(sx + 12 * scale, sy - 3 * scale)
      ctx.lineTo(sx + 6 * scale, sy + 2 * scale)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = PALETTE.rock
      ctx.beginPath()
      ctx.moveTo(sx - 7 * scale, sy - 11 * scale)
      ctx.lineTo(sx + 4 * scale, sy - 13 * scale)
      ctx.lineTo(sx + 2 * scale, sy - 6 * scale)
      ctx.lineTo(sx - 5 * scale, sy - 5 * scale)
      ctx.closePath()
      ctx.fill()
      return
    }
    case 'lamp': {
      shadow(ctx, sx, sy, 8)
      ctx.fillStyle = '#6b7280'
      ctx.fillRect(sx - 2.5, sy - 46, 5, 46)
      ctx.fillStyle = '#4b5563'
      ellipse(ctx, sx, sy, 8, 3.5)
      ctx.fill()
      ctx.fillStyle = '#fff3c4'
      roundRect(ctx, sx - 8, sy - 58, 16, 14, 5)
      ctx.fill()
      ctx.strokeStyle = '#4b5563'
      ctx.lineWidth = 2
      ctx.stroke()
      return
    }
    case 'bench': {
      shadow(ctx, sx, sy + 1, 18)
      ctx.fillStyle = PALETTE.trunk
      ctx.beginPath()
      ctx.moveTo(sx - 20, sy - 8)
      ctx.lineTo(sx, sy - 18)
      ctx.lineTo(sx + 20, sy - 8)
      ctx.lineTo(sx, sy + 2)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = PALETTE.trunkDark
      ctx.beginPath()
      ctx.moveTo(sx - 20, sy - 8)
      ctx.lineTo(sx, sy + 2)
      ctx.lineTo(sx, sy + 6)
      ctx.lineTo(sx - 20, sy - 4)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = PALETTE.trunk
      ctx.fillRect(sx - 2, sy - 30, 4, 14)
      ctx.beginPath()
      ctx.moveTo(sx - 18, sy - 26)
      ctx.lineTo(sx + 2, sy - 34)
      ctx.lineTo(sx + 2, sy - 28)
      ctx.lineTo(sx - 18, sy - 20)
      ctx.closePath()
      ctx.fill()
      return
    }
    case 'sign': {
      shadow(ctx, sx, sy, 9)
      ctx.fillStyle = PALETTE.trunkDark
      ctx.fillRect(sx - 3, sy - 40, 6, 40)
      ctx.fillStyle = '#63aee0'
      roundRect(ctx, sx - 20, sy - 60, 40, 24, 6)
      ctx.fill()
      ctx.strokeStyle = '#356f9c'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.font = `13px ${UI_FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🚏', sx, sy - 47)
      return
    }
    case 'fountain': {
      // Anchored on a tile corner: covers the 2×2 block around (p.x, p.y).
      footprintPath(ctx, p.x - 1, p.y - 1, p.x + 1, p.y + 1)
      ctx.fillStyle = '#e3dac6'
      ctx.fill()
      ctx.strokeStyle = '#cbbfa5'
      ctx.lineWidth = 3
      ctx.stroke()
      footprintPath(ctx, p.x - 0.72, p.y - 0.72, p.x + 0.72, p.y + 0.72, 4)
      ctx.fillStyle = PALETTE.water
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      const r = 6 + Math.sin(time * 3) * 2
      ellipse(ctx, sx, sy - 6, r * 2.2, r)
      ctx.fill()
      ctx.fillStyle = '#e3dac6'
      ellipse(ctx, sx, sy - 12, 8, 4)
      ctx.fill()
      ctx.fillStyle = '#cbbfa5'
      ctx.fillRect(sx - 3, sy - 34, 6, 22)
      ctx.fillStyle = '#e3dac6'
      ellipse(ctx, sx, sy - 34, 11, 5)
      ctx.fill()
      // Water jets.
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.lineWidth = 2
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + time * 0.6
        const t = (Math.sin(time * 3 + i) + 1) / 2
        ctx.beginPath()
        ctx.moveTo(sx, sy - 38)
        ctx.quadraticCurveTo(
          sx + Math.cos(a) * 10,
          sy - 46 - t * 4,
          sx + Math.cos(a) * 20,
          sy - 20 + Math.abs(Math.sin(a)) * 6,
        )
        ctx.stroke()
      }
      return
    }
    case 'board': {
      shadow(ctx, sx, sy + 1, 20)
      ctx.fillStyle = PALETTE.trunkDark
      ctx.fillRect(sx - 18, sy - 34, 5, 34)
      ctx.fillStyle = PALETTE.trunkDark
      ctx.fillRect(sx + 13, sy - 34, 5, 34)
      ctx.fillStyle = '#c98f5e'
      roundRect(ctx, sx - 26, sy - 64, 52, 34, 5)
      ctx.fill()
      ctx.strokeStyle = PALETTE.trunkDark
      ctx.lineWidth = 2.5
      ctx.stroke()
      // Pinned notes, gently fluttering.
      const notes = [
        [-16, -56, '#fff8d6'],
        [0, -58, '#ffe3e8'],
        [15, -55, '#dff2ff'],
      ] as const
      notes.forEach(([ox, oy, color], i) => {
        const flap = Math.sin(time * 2.2 + i) * 1.2
        ctx.save()
        ctx.translate(sx + ox, sy + oy)
        ctx.rotate(flap * 0.04)
        ctx.fillStyle = color
        roundRect(ctx, -6, -7, 12, 15, 2)
        ctx.fill()
        ctx.strokeStyle = 'rgba(0,0,0,0.12)'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.restore()
      })
      const gable = toScreen(p.x, p.y)
      ctx.fillStyle = '#a05744'
      ctx.beginPath()
      ctx.moveTo(gable.sx - 30, sy - 62)
      ctx.lineTo(gable.sx, sy - 76)
      ctx.lineTo(gable.sx + 30, sy - 62)
      ctx.closePath()
      ctx.fill()
      return
    }
    case 'stall': {
      shadow(ctx, sx, sy + 1, 20)
      ctx.fillStyle = PALETTE.trunk
      ctx.fillRect(sx - 20, sy - 44, 4, 44)
      ctx.fillRect(sx + 16, sy - 44, 4, 44)
      // Counter surface.
      footprintPath(ctx, p.x - 0.5, p.y - 0.5, p.x + 0.5, p.y + 0.5, 22)
      ctx.fillStyle = '#e8dcc0'
      ctx.fill()
      ctx.strokeStyle = '#cbbfa5'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.font = `14px ${UI_FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(p.v > 0.5 ? '🍎' : '🥬', sx, sy - 26)
      // Canopy, with a scalloped valance hanging off its front edge.
      footprintPath(ctx, p.x - 0.62, p.y - 0.62, p.x + 0.62, p.y + 0.62, 46)
      ctx.fillStyle = '#ef7f6d'
      ctx.fill()
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#d2604f' : PALETTE.paper
        ctx.beginPath()
        ctx.moveTo(sx - 22 + i * 9, sy - 44)
        ctx.lineTo(sx - 13 + i * 9, sy - 44)
        ctx.lineTo(sx - 15 + i * 9, sy - 37)
        ctx.lineTo(sx - 20 + i * 9, sy - 37)
        ctx.closePath()
        ctx.fill()
      }
      return
    }
    case 'planter': {
      ctx.fillStyle = '#c98f5e'
      footprintPath(ctx, p.x - 0.42, p.y - 0.42, p.x + 0.42, p.y + 0.42, 10)
      ctx.fillStyle = PALETTE.leafDark
      ctx.fill()
      ctx.fillStyle = '#c98f5e'
      ctx.beginPath()
      ctx.moveTo(sx - 22, sy - 4)
      ctx.lineTo(sx, sy + 7)
      ctx.lineTo(sx + 22, sy - 4)
      ctx.lineTo(sx + 22, sy - 12)
      ctx.lineTo(sx, sy - 1)
      ctx.lineTo(sx - 22, sy - 12)
      ctx.closePath()
      ctx.fill()
      for (let i = 0; i < 3; i++) {
        const ox = (i - 1) * 9
        const bob = Math.sin(time * 2 + i + p.v * 6) * 1
        ctx.fillStyle = FLOWER_COLORS[(i + Math.floor(p.v * 5)) % FLOWER_COLORS.length]
        ellipse(ctx, sx + ox + bob, sy - 16, 4, 4)
        ctx.fill()
      }
      return
    }
    case 'balloon': {
      const bob = Math.sin(time * 1.4 + p.v * 6) * 4
      ctx.strokeStyle = 'rgba(80,70,60,0.5)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx + 2, sy - 34 + bob)
      ctx.stroke()
      ctx.fillStyle = FLOWER_COLORS[Math.floor(p.v * 5) % 5]
      ellipse(ctx, sx + 2, sy - 44 + bob, 11, 13)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.45)'
      ellipse(ctx, sx - 1, sy - 48 + bob, 3.5, 4.5)
      ctx.fill()
      return
    }
    case 'lantern': {
      const glow = 0.7 + Math.sin(time * 2 + p.v * 5) * 0.1
      shadow(ctx, sx, sy, 8)
      ctx.fillStyle = PALETTE.trunkDark
      ctx.fillRect(sx - 2, sy - 34, 4, 34)
      ctx.fillStyle = `rgba(255,196,120,${glow})`
      roundRect(ctx, sx - 9, sy - 50, 18, 18, 8)
      ctx.fill()
      ctx.strokeStyle = '#a05744'
      ctx.lineWidth = 2
      ctx.stroke()
      return
    }
  }
}

// ---------------------------------------------------------------- characters

export type Facing = 'n' | 's' | 'e' | 'w'

export interface CharacterSkin {
  body: string
  bodyDark: string
  fur: string
  furDark: string
  hair?: string
  ear?: 'cat' | 'dog' | 'bear' | 'rabbit' | 'bird' | 'none'
}

export interface CharacterOpts {
  facing: Facing
  /** Accumulated walk cycle in radians; 0 while standing still. */
  phase: number
  moving: boolean
  skin: CharacterSkin
  scale?: number
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  o: CharacterOpts,
): void {
  const { sx, sy } = toScreen(x, y)
  const s = o.scale ?? 1
  const swing = o.moving ? Math.sin(o.phase) : 0
  const bob = o.moving ? Math.abs(Math.sin(o.phase)) * 2.2 : 0
  const back = o.facing === 'n'
  const flip = o.facing === 'w' ? -1 : 1

  shadow(ctx, sx, sy, 13 * s, 0.2)

  ctx.save()
  ctx.translate(sx, sy - bob)
  ctx.scale(s * flip, s)

  // Legs
  ctx.fillStyle = o.skin.bodyDark
  roundRect(ctx, -8 + swing * 3, -12, 7, 13, 3)
  ctx.fill()
  roundRect(ctx, 1 - swing * 3, -12, 7, 13, 3)
  ctx.fill()

  // Body
  ctx.fillStyle = o.skin.body
  roundRect(ctx, -11, -30, 22, 21, 9)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  roundRect(ctx, -8, -28, 7, 16, 4)
  ctx.fill()

  // Arms
  ctx.fillStyle = o.skin.fur
  roundRect(ctx, -15, -28 - swing * 3, 6, 15, 3)
  ctx.fill()
  roundRect(ctx, 9, -28 + swing * 3, 6, 15, 3)
  ctx.fill()

  // Ears, drawn behind the head. The head is an ellipse centered at (0,-42)
  // with radii 14×13, so anything that should read as an ear has to clear
  // y = -55 (or sit outside |x| = 14) or it vanishes under the skull.
  const ear = o.skin.ear ?? 'none'
  ctx.fillStyle = o.skin.furDark
  if (ear === 'cat') {
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * 13, -47)
      ctx.lineTo(side * 7, -64)
      ctx.lineTo(side * 1, -45)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(244,150,165,0.6)'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * 10.5, -49)
      ctx.lineTo(side * 7, -59)
      ctx.lineTo(side * 4, -48)
      ctx.closePath()
      ctx.fill()
    }
  } else if (ear === 'dog') {
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 14, -45, 5.5, 10.5)
      ctx.fill()
    }
  } else if (ear === 'bear') {
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 10.5, -53, 6.5, 6.5)
      ctx.fill()
    }
  } else if (ear === 'rabbit') {
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 7, -63, 4.5, 13)
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(244,150,165,0.55)'
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 7, -64, 2.2, 9)
      ctx.fill()
    }
  } else if (ear === 'bird') {
    ctx.beginPath()
    ctx.moveTo(-4, -52)
    ctx.lineTo(1, -64)
    ctx.lineTo(4, -51)
    ctx.closePath()
    ctx.fill()
  }

  // Head
  ctx.fillStyle = o.skin.fur
  ellipse(ctx, 0, -42, 14, 13)
  ctx.fill()

  if (o.skin.hair) {
    ctx.fillStyle = o.skin.hair
    ctx.beginPath()
    ctx.ellipse(0, -46, 14, 11, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(-9, -44, 5, 8, 0.4, 0, Math.PI * 2)
    ctx.fill()
  }

  if (!back) {
    // A lighter muzzle patch is what separates "animal" from "pale circle".
    const furry = ear === 'cat' || ear === 'dog' || ear === 'bear'
    if (furry) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ellipse(ctx, 0, -35, 7.5, 5.5)
      ctx.fill()
    }

    ctx.fillStyle = PALETTE.ink
    ellipse(ctx, -5.5, -42, 2.4, 3)
    ctx.fill()
    ellipse(ctx, 5.5, -42, 2.4, 3)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ellipse(ctx, -6.2, -43.2, 0.9, 1)
    ctx.fill()
    ellipse(ctx, 4.8, -43.2, 0.9, 1)
    ctx.fill()

    ctx.fillStyle = 'rgba(244,140,150,0.5)'
    ellipse(ctx, -10, -37, 3, 2)
    ctx.fill()
    ellipse(ctx, 10, -37, 3, 2)
    ctx.fill()

    if (ear === 'bird') {
      ctx.fillStyle = '#f0b455'
      ctx.beginPath()
      ctx.moveTo(-3.5, -37)
      ctx.lineTo(3.5, -37)
      ctx.lineTo(0, -31)
      ctx.closePath()
      ctx.fill()
    } else {
      if (furry) {
        ctx.fillStyle = PALETTE.ink
        ellipse(ctx, 0, -37, 2, 1.5)
        ctx.fill()
      }
      ctx.strokeStyle = PALETTE.ink
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(0, furry ? -34.5 : -37, 3.2, 0.2 * Math.PI, 0.8 * Math.PI)
      ctx.stroke()
    }
  }

  ctx.restore()
}

/** Speech bubble above an NPC. */
export function drawBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  time: number,
): void {
  const { sx, sy } = toScreen(x, y)
  const bob = Math.sin(time * 2) * 1.5
  ctx.save()
  ctx.font = `600 11px ${UI_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const w = Math.min(150, ctx.measureText(text).width + 16)
  const top = sy - 78 + bob
  ctx.fillStyle = 'rgba(255,253,247,0.96)'
  roundRect(ctx, sx - w / 2, top - 12, w, 24, 12)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(sx - 4, top + 11)
  ctx.lineTo(sx + 5, top + 11)
  ctx.lineTo(sx, top + 18)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = PALETTE.ink
  ctx.fillText(text, sx, top, w - 12)
  ctx.restore()
}

// ---------------------------------------------------------------- navigation

/**
 * The in-town wayfinder: a breadcrumb of chevrons flowing along the BFS route
 * toward the destination. This is the piece that makes "길찾기" legible inside
 * the game world rather than as a separate map screen.
 */
export function drawTrail(
  ctx: CanvasRenderingContext2D,
  tiles: { tx: number; ty: number }[],
  time: number,
  accent = '#ffbe22',
  rim = '#8a5a12',
): void {
  ctx.save()
  ctx.lineJoin = 'round'
  for (let i = 1; i < tiles.length; i++) {
    const cur = tiles[i]
    const prev = tiles[i - 1]
    const { sx, sy } = toScreen(cur.tx + 0.5, cur.ty + 0.5)
    // A bright crest travels along the route; every marker stays clearly
    // readable between crests, because pale gold on pale stone disappears.
    const flow = (((time * 2.4 - i * 0.5) % 3) + 3) % 3
    const pulse = flow < 1 ? 1 - Math.abs(flow * 2 - 1) : 0
    const r = 8 + pulse * 3

    ctx.globalAlpha = 0.28
    ctx.fillStyle = 'rgba(50,35,10,1)'
    ellipse(ctx, sx, sy + 1.5, r, r * 0.5)
    ctx.fill()

    ctx.globalAlpha = 0.82 + pulse * 0.18
    ctx.fillStyle = accent
    ellipse(ctx, sx, sy, r, r * 0.5)
    ctx.fill()
    ctx.strokeStyle = rim
    ctx.lineWidth = 1.5
    ctx.stroke()
    if (pulse > 0.15) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ellipse(ctx, sx, sy - 0.5, r * 0.42, r * 0.22)
      ctx.fill()
    }

    // A chevron every couple of steps, pointing the way.
    if (i % 2 === 0) {
      const from = toScreen(prev.tx + 0.5, prev.ty + 0.5)
      const ang = Math.atan2(sy - from.sy, sx - from.sx)
      ctx.save()
      ctx.translate(sx, sy - 14)
      ctx.rotate(ang)
      ctx.globalAlpha = 0.9
      ctx.beginPath()
      ctx.moveTo(9, 0)
      ctx.lineTo(-5, -7)
      ctx.lineTo(-1.5, 0)
      ctx.lineTo(-5, 7)
      ctx.closePath()
      ctx.fillStyle = accent
      ctx.fill()
      ctx.strokeStyle = rim
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.restore()
}

/**
 * The route drawn *over* everything, faintly. The bright stepping stones are a
 * ground decal, so a tall roof between you and the destination hides whole
 * stretches of them and the guidance reads as broken. This dashed overlay keeps
 * the line continuous no matter what stands in the way.
 */
export function drawRouteOverlay(
  ctx: CanvasRenderingContext2D,
  tiles: { tx: number; ty: number }[],
  time: number,
  accent = '#ffbe22',
): void {
  if (tiles.length < 2) return
  ctx.save()
  ctx.globalAlpha = 0.38
  ctx.strokeStyle = accent
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([7, 9])
  ctx.lineDashOffset = -((time * 26) % 16)
  ctx.beginPath()
  for (let i = 0; i < tiles.length; i++) {
    const { sx, sy } = toScreen(tiles[i].tx + 0.5, tiles[i].ty + 0.5)
    if (i === 0) ctx.moveTo(sx, sy)
    else ctx.lineTo(sx, sy)
  }
  ctx.stroke()
  ctx.setLineDash([])

  // Destination pin, always on top so the target never disappears.
  const goal = tiles[tiles.length - 1]
  const { sx, sy } = toScreen(goal.tx + 0.5, goal.ty + 0.5)
  const bob = Math.sin(time * 3) * 3
  ctx.globalAlpha = 1
  ctx.font = `20px ${UI_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('📍', sx, sy - 30 - bob)
  ctx.restore()
}

/**
 * Pulsing ring on the destination tile. The pin itself belongs to
 * drawRouteOverlay, which draws above the buildings — one pin, always visible.
 */
export function drawGoalMarker(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  time: number,
  accent = '#ffbe22',
): void {
  const pulse = (Math.sin(time * 3) + 1) / 2
  ctx.save()
  ctx.globalAlpha = 0.35 + pulse * 0.45
  tilePath(ctx, tx + 0.5, ty + 0.5, -2 - pulse * 6)
  ctx.strokeStyle = accent
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.restore()
}

/** Highlight for the tile a shop item is about to be dropped on. */
export function drawPlacementCursor(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  ok: boolean,
  time: number,
): void {
  const pulse = (Math.sin(time * 5) + 1) / 2
  ctx.save()
  tilePath(ctx, tx + 0.5, ty + 0.5, -1)
  ctx.fillStyle = ok ? `rgba(120,220,140,${0.3 + pulse * 0.2})` : `rgba(240,110,110,${0.3 + pulse * 0.2})`
  ctx.fill()
  ctx.strokeStyle = ok ? '#3fa85c' : '#d24d4d'
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.restore()
}
