import type Phaser from 'phaser'
import { AIR_TICKS, anchorOf, beamBox, BODY_H, boatPlank, cabinPose, cabinSpot, evaluate, handAngle, live, magnetAt, plankY, toysOf, type GameState, type LevelMap } from '@trio/game-core'
import { COLOR, T } from './scene.ts'
import { drawTerrain } from './scenery.ts'

type Paint = (key: string, w: number, h: number, px: number, fn: (c: CanvasRenderingContext2D) => void) => void
type G = Phaser.GameObjects.Graphics
type Mix = (a: number, b: number) => number
const INK = 0x3a2a4a, GATE = [0xffc93c, 0x14b3a4, 0xff7ac0, 0x9a5be8, 0xff8a3c, 0x5b8def, 0xb5793a, 0xf7f3ea]

export function paintToys(paint: Paint) {
  paint('m-ball', 2, 2, 110, (c) => {
    const g = c.createRadialGradient(0.7, 0.6, 0.1, 1, 1, 1); g.addColorStop(0, '#fff3d0'); g.addColorStop(0.5, '#e8a04a'); g.addColorStop(1, '#a8582a')
    c.beginPath(); c.arc(1, 1, 0.95, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = '#3a2a4a'; c.lineWidth = 0.08; c.stroke()
    c.lineWidth = 0.09; c.strokeStyle = '#7a3e1cb0'; c.beginPath(); c.moveTo(0.1, 1); c.quadraticCurveTo(1, 0.45, 1.9, 1); c.moveTo(1, 0.08); c.quadraticCurveTo(0.45, 1, 1, 1.92); c.moveTo(1, 0.08); c.quadraticCurveTo(1.6, 1, 1, 1.92); c.stroke()
  })
  paint('m-doom', 2, 2, 110, (c) => {
    c.fillStyle = '#3a2a4a'; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.beginPath(); c.moveTo(1 + Math.cos(a - 0.18) * 0.72, 1 + Math.sin(a - 0.18) * 0.72); c.lineTo(1 + Math.cos(a) * 0.99, 1 + Math.sin(a) * 0.99); c.lineTo(1 + Math.cos(a + 0.18) * 0.72, 1 + Math.sin(a + 0.18) * 0.72); c.fill() }
    const g = c.createRadialGradient(0.75, 0.7, 0.1, 1, 1, 0.8); g.addColorStop(0, '#ff9a8a'); g.addColorStop(1, '#a01c34'); c.beginPath(); c.arc(1, 1, 0.76, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = '#3a2a4a'; c.lineWidth = 0.07; c.stroke()
  })
  paint('m-magnet', 2, 1.6, 90, (c) => {
    c.lineCap = 'butt'; for (const [w, col] of [[0.56, '#3a2a4a'], [0.42, '#e0342c']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0.42, 1.5); c.lineTo(0.42, 0.8); c.arc(1, 0.8, 0.58, Math.PI, 0); c.lineTo(1.58, 1.5); c.stroke() }
    c.fillStyle = '#eef2f6'; c.fillRect(0.21, 1.12, 0.42, 0.4); c.fillRect(1.37, 1.12, 0.42, 0.4)
  })
}

/** Hình của các món đồ chơi vật lý. Mọi vị trí đều tính bằng đúng hàm mà phần va chạm dùng. */
export class ToyArt {
  private back: G; private mid: G; private front: G
  private items: Phaser.GameObjects.Image[] = []
  private balls: Phaser.GameObjects.Image[] = []
  private spin: number[] = []
  private magnets = new Map<string, Phaser.GameObjects.Image>()
  private cabins = new Map<string, Phaser.GameObjects.Image>()
  private veils = new Map<string, Phaser.GameObjects.Image>()
  /** Lớp tối của màn cầm đèn: ảnh nhỏ phủ đúng khung nhìn, khoét sáng quanh các nguồn sáng. */
  dark: Phaser.GameObjects.Image | null = null
  private shade: CanvasRenderingContext2D | null = null
  private boing = new Map<string, number>()
  private busy = false

  constructor(private scene: Phaser.Scene & { paint: Paint }) { this.back = scene.add.graphics(); this.mid = scene.add.graphics().setDepth(2); this.front = scene.add.graphics().setDepth(6) }

  bounce(map: LevelMap, x: number, y: number) { for (const [id, b] of toysOf(map, 'tramp')) if (Math.abs(b.y - y) < 0.5 && x > b.x - 0.3 && x < b.x + b.w + 0.3) this.boing.set(id, 0.4) }

  setup(map: LevelMap, tint: (id: string) => number) {
    for (const i of this.items) i.destroy()
    this.items = []; this.balls = []; this.magnets.clear(); this.cabins.clear(); this.veils.clear(); this.boing.clear(); this.dark = null; this.shade = null
    this.tint = tint; this.busy = true
    const add = (x: number, y: number, key: string, w: number, h: number, depth: number) => { const i = this.scene.add.image(x * T, y * T, key).setDisplaySize(w * T, h * T).setDepth(depth); this.items.push(i); return i }
    this.balls = (map.balls ?? []).map((b) => add(b.x, b.y - b.r, b.deadly ? 'm-doom' : 'm-ball', b.r * 2, b.r * 2, 3)); this.spin = this.balls.map(() => 0)
    for (const [id, b] of toysOf(map, 'magnet')) this.magnets.set(id, add(b.x, b.y, 'm-magnet', 2, 1.6, 3))
    for (const [id, b] of toysOf(map, 'cabin')) {
      const key = `terrain-c-${id}`, solid = (x: number, y: number) => map.tiles[b.y + y]?.[b.x + x]
      if (!this.scene.textures.exists(key)) this.scene.paint(key, b.w, b.h, 44, (c) => {
        c.fillStyle = '#23315c22'; c.fillRect(0, 0, b.w, b.h)
        for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
          const t = solid(x, y)
          if (t === '#') { c.fillStyle = (x + y) % 2 ? '#7f8fc4' : '#8b9bd0'; c.fillRect(x - 0.01, y - 0.01, 1.02, 1.02); c.fillStyle = '#ffffff2c'; c.fillRect(x + 0.1, y + 0.1, 0.8, 0.12); c.fillStyle = '#23315c66'; for (const [u, v] of [[0.16, 0.16], [0.84, 0.16], [0.16, 0.84], [0.84, 0.84]] as const) { c.beginPath(); c.arc(x + u, y + v, 0.05, 0, 7); c.fill() } }
          else if (t === 'H') { c.strokeStyle = '#ffe08a'; c.lineWidth = 0.12; c.beginPath(); for (const u of [0.2, 0.8]) { c.moveTo(x + u, y); c.lineTo(x + u, y + 1) } for (const v of [0.25, 0.75]) { c.moveTo(x + 0.2, y + v); c.lineTo(x + 0.8, y + v) } c.stroke() }
        }
        c.strokeStyle = '#23315c'; c.lineWidth = 0.09; c.beginPath()
        for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (solid(x, y) === '#') { if (y && solid(x, y - 1) !== '#') { c.moveTo(x, y); c.lineTo(x + 1, y) } if (y < b.h - 1 && solid(x, y + 1) !== '#') { c.moveTo(x, y + 1); c.lineTo(x + 1, y + 1) } if (x && solid(x - 1, y) !== '#') { c.moveTo(x, y); c.lineTo(x, y + 1) } if (x < b.w - 1 && solid(x + 1, y) !== '#') { c.moveTo(x + 1, y); c.lineTo(x + 1, y + 1) } }
        c.stroke()
      })
      this.cabins.set(id, add(b.x + b.w / 2, b.y + b.h / 2, key, b.w, b.h, 0))
    }
    for (const [id, b] of toysOf(map, 'veil')) {
      const key = `terrain-v-${id}`, rock = { ...map, tiles: map.tiles.map((r, y) => (y >= b.y && y < b.y + b.h ? r.slice(0, b.x) + '#'.repeat(b.w) + r.slice(b.x + b.w) : r)) }
      if (!this.scene.textures.exists(key)) this.scene.paint(key, b.w, b.h, 48, (c) => { c.translate(-b.x, -b.y); drawTerrain(c, rock, b) })
      this.veils.set(id, add(b.x + b.w / 2, b.y + b.h / 2, key, b.w + 0.04, b.h + 0.04, 7))
    }
    if (map.lantern) {
      if (this.scene.textures.exists('shade')) this.scene.textures.remove('shade')
      this.shade = this.scene.textures.createCanvas('shade', 160, 90)!.getContext(); this.dark = add(0, 0, 'shade', 32, 18, 7)
    }
  }
  private tint = (_: string) => 0xffffff

  /** Phủ tối đúng khung nhìn hiện tại. */
  shadow(map: LevelMap, s: GameState, left: number, top: number, w: number, h: number, who: (i: number) => { x: number; y: number }) {
    const c = this.shade
    if (!c || !this.dark) return
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.fillStyle = 'rgba(14,16,48,0.88)'; c.fillRect(0, 0, 160, 90); c.globalCompositeOperation = 'destination-out'
    const k = 160 / w, hole = (x: number, y: number, r: number, a = 1) => { const u = (x * T - left) * k, v = (y * T - top) * (90 / h), q = r * T * k, g = c.createRadialGradient(u, v, 0, u, v, q); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.72, `rgba(0,0,0,${a * 0.9})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(u, v, q, 0, 7); c.fill() }
    s.players.forEach((p, i) => { const q = who(i); hole(q.x / T, q.y / T - 0.7, i ? 1.9 : map.lantern! + 0.6, i ? 0.75 : 1); void p })
    for (const [id, b] of toysOf(map, 'lamp')) if (live(s, id)) hole(b.x, b.y, b.r + 0.6)
    for (const e of map.exits) hole(e.x, e.y - 1, 1.6, 0.6)
    for (const f of map.flags ?? []) hole(f.x, f.y - 1.4, 1.8, 0.6);
    (this.scene.textures.get('shade') as Phaser.Textures.CanvasTexture).refresh()
    this.dark.setPosition(left + w / 2, top + h / 2).setDisplaySize(w, h)
  }

  draw(map: LevelMap, s: GameState, q: GameState, mix: Mix, now: number, spots: { x: number; y: number }[]) {
    if (!this.busy) return
    const b0 = this.back.clear(), g = this.mid.clear(), f = this.front.clear(), at = (id: string) => mix(q.movers[id]!.at, s.movers[id]!.at)
    for (const [id, b] of toysOf(map, 'gravity')) {
      const on = live(s, id), c = 0x9a5be8
      b0.fillStyle(c, on ? 0.2 : 0.05).fillRect(b.x * T, b.y * T, b.w * T, b.h * T).lineStyle(3, c, on ? 0.75 : 0.25).strokeRect(b.x * T, b.y * T, b.w * T, b.h * T)
      if (on) for (let i = 0; i < b.w; i += 2) for (let j = 0; j < Math.ceil(b.h / 3); j++) { const x = b.x + i + 1, y = b.y + b.h - ((now * 1.6 + j * 3 + (i % 4)) % b.h), a = Math.min(1, y - b.y, b.y + b.h - y) * 0.5; b0.lineStyle(4, 0xe6ccff, a).beginPath().moveTo((x - 0.25) * T, y * T).lineTo(x * T, (y - 0.28) * T).lineTo((x + 0.25) * T, y * T).strokePath() }
    }
    for (const [id, b] of toysOf(map, 'wind')) {
      const on = live(s, id), up = b.vy ?? 0, side = b.vx ?? 0
      b0.fillStyle(0xdff6ff, on ? 0.2 : 0.06).fillRect(b.x * T, b.y * T, b.w * T, b.h * T)
      if (!on) continue
      const n = Math.ceil((b.w * b.h) / 5)
      for (let i = 0; i < n; i++) {
        const u = (i * 0.618) % 1, v = (i * 0.383) % 1, t = now * 0.09
        if (up) { const len = 1.3, y = ((v + (t * up) / b.h * 6) % 1 + 1) % 1; const x = (b.x + u * b.w) * T, yy = (b.y + y * b.h) * T; f.lineStyle(3, 0xffffff, 0.55).lineBetween(x, Math.max(b.y * T, yy - len * T / 2), x, Math.min((b.y + b.h) * T, yy + len * T / 2)) }
        if (side) { const x = ((u + (t * side) / b.w * 6) % 1 + 1) % 1, xx = (b.x + x * b.w) * T, y = (b.y + v * b.h) * T; f.lineStyle(3, 0xffffff, 0.55).lineBetween(Math.max(b.x * T, xx - 0.7 * T), y, Math.min((b.x + b.w) * T, xx + 0.7 * T), y) }
      }
      if (up < 0 && b.y + b.h <= map.tiles.length) { const x = (b.x + b.w / 2) * T, y = (b.y + b.h) * T, a = Math.sin(now * 22) * b.w * 0.42 * T; g.fillStyle(INK, 1).fillRect((b.x + 0.1) * T, y - 5, (b.w - 0.2) * T, 7).fillStyle(0xbfd4e6, 1).fillEllipse(x + a / 2, y - 9, Math.abs(a), 8).fillEllipse(x - a / 2, y - 9, Math.abs(a), 8).fillStyle(INK, 1).fillCircle(x, y - 9, 7) }
    }
    for (const [id, b] of toysOf(map, 'belt')) {
      const on = live(s, id), x = b.x * T, y = b.y * T, w = b.w * T, dir = Math.sign(b.speed)
      g.fillStyle(INK, 1).fillRoundedRect(x, y - 2, w, 0.42 * T, 8).fillStyle(0x59627c, 1).fillRoundedRect(x + 3, y, w - 6, 0.3 * T, 6)
      for (let d = on ? ((now * b.speed) % 1 + 1) % 1 : 0.5; d < b.w; d++) { const u = x + d * T; if (u > x + 10 && u < x + w - 10) g.lineStyle(4, 0xffc93c, 1).beginPath().moveTo(u - 5 * dir, y + 2).lineTo(u + 4 * dir, y + 0.15 * T).lineTo(u - 5 * dir, y + 0.28 * T).strokePath() }
    }
    for (const [id, b] of toysOf(map, 'tramp')) {
      const t = Math.max(0, (this.boing.get(id) ?? 0) - 1 / 60), load = s.players.some((p) => p.grounded && Math.abs(p.y - b.y) < 0.02 && p.x > b.x && p.x < b.x + b.w), dip = (t ? Math.sin(t * 40) * t * 0.9 : load ? 0.12 : 0) * T, x = b.x * T, w = b.w * T, y = b.y * T; this.boing.set(id, t)
      for (const u of [0.15, b.w - 0.15]) g.lineStyle(8, INK, 1).lineBetween(x + u * T, y - 2, x + u * T, y + 0.45 * T)
      for (const [wd, c] of [[13, INK], [7, 0x2fc4e8]] as const) { g.lineStyle(wd, c, 1).beginPath().moveTo(x + 4, y); for (let i = 1; i <= 12; i++) { const k = i / 12; g.lineTo(x + 4 + (w - 8) * k, y + dip * 4 * k * (1 - k)) } g.strokePath() }
      g.fillStyle(0xff7ac0, 1).fillRoundedRect(x - 2, y - 7, 0.4 * T, 13, 6).fillRoundedRect(x + w - 0.4 * T + 2, y - 7, 0.4 * T, 13, 6)
    }
    for (const [id, b] of toysOf(map, 'goo')) {
      const x = b.x * T, y = (b.y + b.h) * T, w = b.w * T, c = live(s, id) ? 0xff8ad0 : 0xb8b0c0
      g.fillStyle(0xc2408e, 1).fillRoundedRect(x, y - 0.34 * T, w, 0.4 * T, 8).fillStyle(c, 1).fillRoundedRect(x + 2, y - 0.3 * T, w - 4, 0.34 * T, 7)
      for (let i = 0; i < b.w * 2; i++) g.fillStyle(c, 1).fillCircle(x + (i + 0.5) * T / 2, y - (0.3 + Math.sin(now * 2 + i * 1.7) * 0.05) * T, 0.13 * T).fillStyle(0xffffff, 0.7).fillCircle(x + (i + 0.42) * T / 2, y - 0.36 * T, 2.5)
    }
    s.players.forEach((p, i) => { if (p.stuck > 0) { const o = spots[i]!; for (const d of [-0.5, -0.2, 0.2, 0.5]) f.lineStyle(6, 0xff8ad0, 0.9).lineBetween(o.x + d * 0.5 * T, o.y - 0.35 * T, o.x + d * T * 1.2, o.y); f.lineStyle(4, 0xffffff, 1).beginPath().arc(o.x, o.y - 1.9 * T, 9, -Math.PI / 2, -Math.PI / 2 + (p.stuck / 420) * 6.28).strokePath() } })
    toysOf(map, 'warp').forEach(([id, b], i) => {
      const c = GATE[(b.tint ?? i) % GATE.length]!, x = b.x * T, y = (b.y - 0.95) * T, on = live(s, id)
      g.fillStyle(INK, 1).fillEllipse(x, y, 1.45 * T, 2.05 * T).fillStyle(c, on ? 1 : 0.3).fillEllipse(x, y, 1.25 * T, 1.85 * T).fillStyle(0xfffdf5, on ? 0.9 : 0.25).fillEllipse(x, y, 0.95 * T, 1.5 * T)
      if (on) for (let n = 0; n < 3; n++) { const k = (now * 0.5 + n / 3) % 1; g.lineStyle(4, c, k).strokeEllipse(x, y, (1 - k) * 0.95 * T, (1 - k) * 1.5 * T) }
    })
    for (const [, b] of toysOf(map, 'vent')) for (let i = 0; i < 5; i++) { const k = (now * 0.6 + i / 5) % 1; f.fillStyle(0xffffff, 0.8 - k * 0.6).fillCircle((b.x + Math.sin(now * 3 + i * 2) * 0.25) * T, (b.y + 0.9 - k * 2) * T, (0.09 + (i % 3) * 0.05) * T) }
    for (const [id, b] of toysOf(map, 'tank')) {
      const a = at(id); if (a <= 0) continue
      const y = b.y + b.h * (1 - a), wave = (x: number) => (y + Math.sin(x * 1.2 + now * 2.4) * 0.06 + Math.sin(x * 0.55 - now * 1.6) * 0.05) * T
      f.fillStyle(0x36c5d8, 0.34).beginPath().moveTo(b.x * T, (b.y + b.h) * T); for (let x = 0; x <= b.w; x += 0.5) f.lineTo((b.x + x) * T, wave(b.x + x)); f.lineTo((b.x + b.w) * T, (b.y + b.h) * T).closePath().fillPath()
      f.lineStyle(4, 0xeaffff, 0.9).beginPath().moveTo(b.x * T, wave(b.x)); for (let x = 0.5; x <= b.w; x += 0.5) f.lineTo((b.x + x) * T, wave(b.x + x)); f.strokePath()
      for (let i = 0; i < b.w * b.h / 14; i++) { const u = (i * 0.618) % 1, k = (now * 0.12 + i * 0.37) % 1; f.fillStyle(0xffffff, 0.45).fillCircle((b.x + u * b.w) * T, (b.y + b.h - k * b.h * a) * T, 2 + (i % 3) * 1.5) }
    }
    s.players.forEach((p, i) => { if (p.air < AIR_TICKS - 30 && !p.dead) { const o = spots[i]!, k = p.air / AIR_TICKS, w = 46; f.fillStyle(INK, 0.9).fillRoundedRect(o.x - w / 2 - 3, o.y - 2.05 * T, w + 6, 13, 6).fillStyle(k < 0.35 && now % 0.4 < 0.2 ? 0xffffff : k < 0.35 ? 0xff4a5a : 0x7fe6ff, 1).fillRoundedRect(o.x - w / 2, o.y - 2.05 * T + 3, Math.max(6, w * k), 7, 3) } })

    // Phòng biết đi
    for (const [id, img] of this.cabins) {
      const b = map.barriers[id]!; if (b.kind !== 'cabin') continue
      const n = cabinPose(s, id), p = cabinSpot(b, n.step, n.k); img.setPosition((p.x + b.w / 2) * T, (p.y + b.h / 2) * T).setRotation(p.a)
      const c = this.tint(id); g.lineStyle(5, c, n.k > 0 ? 1 : 0.55)
      const cx = (p.x + b.w / 2) * T, cy = (p.y + b.h / 2) * T, ca = Math.cos(p.a), sa = Math.sin(p.a), hw = b.w / 2 * T - 2, hh = b.h / 2 * T - 2
      g.beginPath(); ([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const).forEach(([u, v], i) => { const x = cx + u * hw * ca - v * hh * sa, y = cy + u * hw * sa + v * hh * ca; if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.strokePath()
    }
    // Kim đồng hồ
    const faces = new Set<string>()
    for (const [id, b] of toysOf(map, 'hand')) {
      const key = `${b.x},${b.y}`; if (!faces.has(key)) { faces.add(key); const r = (Math.max(...toysOf(map, 'hand').filter(([, o]) => `${o.x},${o.y}` === key).map(([, o]) => o.len)) + 0.5) * T; b0.fillStyle(0xfff6dc, 0.35).fillCircle(b.x * T, b.y * T, r).lineStyle(9, INK, 0.45).strokeCircle(b.x * T, b.y * T, r); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b0.lineStyle(i % 3 ? 4 : 8, INK, 0.45).lineBetween(b.x * T + Math.cos(a) * r * 0.9, b.y * T + Math.sin(a) * r * 0.9, b.x * T + Math.cos(a) * r * 0.98, b.y * T + Math.sin(a) * r * 0.98) } }
      const a = handAngle(b, at(id)), c = Math.cos(a), d = Math.sin(a), steep = Math.abs(d / (c || 1e-6)) > 1.15, x = b.x * T, y = b.y * T, L = b.len * T
      for (const [w, col, off] of [[20, INK, 10], [13, steep ? 0xd9705a : 0xf2b13c, 10], [4, 0xffe08a, 6]] as const) { const ox = -d * off, oy = c * off; g.lineStyle(w, col, 1).lineBetween(x - c * L + ox, y - d * L + oy, x + c * L + ox, y + d * L + oy) }
      g.fillStyle(INK, 1).fillCircle(x, y + 8, 0.46 * T).fillStyle(0xffffff, 1).fillCircle(x, y + 8, 0.28 * T)
    }
    for (const [id, b] of toysOf(map, 'boat')) {
      const mid = { ...s, movers: { ...s.movers, [id]: { ...s.movers[id]!, at: at(id) }, [id + '.x']: { ...s.movers[id + '.x']!, at: at(id + '.x') } } }, k = boatPlank(b, mid, id), x1 = k.x + k.w
      const slab = (up: number, down: number, inset: number, color: number) => g.fillStyle(color, 1).beginPath().moveTo((k.x + inset) * T, (plankY(k, k.x) + up) * T).lineTo((x1 - inset) * T, (plankY(k, x1) + up) * T).lineTo((x1 - inset * 3 - 0.4) * T, (plankY(k, x1) + down) * T).lineTo((k.x + inset * 3 + 0.4) * T, (plankY(k, k.x) + down) * T).closePath().fillPath()
      slab(0, 1.15, 0, 0x6b3d15); slab(0.08, 1, 0.08, 0xc9743a); slab(0.08, 0.3, 0.08, 0xf2b13c)
      const mast = { x: k.px, y: plankY(k, k.px) }, tip = { x: mast.x + k.slope * 5, y: mast.y - 5 }
      b0.lineStyle(9, 0x6b3d15, 1).lineBetween(mast.x * T, mast.y * T, tip.x * T, tip.y * T).fillStyle(0xfffdf5, 0.92).fillTriangle(tip.x * T, tip.y * T, (mast.x + k.slope * 1.4) * T, (mast.y - 1.4) * T, (mast.x + 2.6 + k.slope * 1.6 + Math.sin(now * 2) * 0.1) * T, (mast.y - 1.6) * T)
    }
    for (const [id, b] of toysOf(map, 'magnet')) {
      const p = magnetAt(b, at(id)), on = live(s, id); this.magnets.get(id)!.setPosition(p.x * T, p.y * T).setAlpha(on ? 1 : 0.65)
      b0.lineStyle(9, INK, 0.8).lineBetween(b.x * T, (b.y - 1) * T, b.to.x * T, (b.to.y - 1) * T).lineStyle(4, 0xe8c27a, 1).lineBetween(b.x * T, (b.y - 1) * T, b.to.x * T, (b.to.y - 1) * T)
      if (on) for (let i = 0; i < 3; i++) { const k = 1 - ((now * 0.8 + i / 3) % 1); b0.lineStyle(4, 0xff5a5a, (1 - k) * 0.6).strokeCircle(p.x * T, p.y * T, k * b.r * T) } else b0.lineStyle(2, 0xff5a5a, 0.25).strokeCircle(p.x * T, p.y * T, b.r * T)
    }
    for (const [id, b] of toysOf(map, 'hook')) {
      const on = live(s, id), near = s.players.some((p) => !p.grounded && !p.grip && Math.hypot(p.x - b.x, p.y - BODY_H / 2 - b.y) <= b.len && b.y < p.y - BODY_H / 2 - 0.5)
      g.lineStyle(9, INK, on ? 1 : 0.4).strokeCircle(b.x * T, b.y * T, 0.34 * T).lineStyle(5, near ? 0x7ed957 : 0xffc93c, on ? 1 : 0.4).strokeCircle(b.x * T, b.y * T, 0.34 * T)
      if (near) g.lineStyle(3, 0x7ed957, 0.7).strokeCircle(b.x * T, b.y * T, (0.55 + Math.sin(now * 9) * 0.08) * T)
    }
    s.players.forEach((p, i) => { const a = p.grip ? anchorOf(map, s, p.grip) : null; if (!a) return; const o = spots[i]!, m = p.grip[0] === '@' ? spots[s.players.findIndex((r) => '@' + r.role === p.grip)]! : { x: a.x * T, y: a.y * T }; for (const [w, c] of [[8, INK], [4, 0xffe08a]] as const) g.lineStyle(w, c, 1).lineBetween(m.x, m.y, o.x, o.y - 0.9 * T) })
    for (const [id, b] of toysOf(map, 'lamp')) { const on = live(s, id); b0.fillStyle(0xffe08a, on ? 0.16 : 0).fillCircle(b.x * T, b.y * T, b.r * T); g.lineStyle(5, INK, 1).lineBetween(b.x * T, (b.y - 0.8) * T, b.x * T, b.y * T).fillStyle(INK, 1).fillCircle(b.x * T, b.y * T, 0.34 * T).fillStyle(on ? 0xffe08a : 0x6b7690, 1).fillCircle(b.x * T, b.y * T, 0.24 * T) }
    // Tường nứt chờ cầu lao vào; máy ép
    for (const [id, b] of toysOf(map, 'door')) if (b.crack && s.barriers[id]! < 0.5) {
      for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const x = (b.x + i) * T, y = (b.y + j) * T; g.fillStyle((i + j) % 2 ? 0xb98d7a : 0xcfa38e, 1).fillRect(x, y, T + 0.5, T + 0.5).lineStyle(3, 0x5a3a3a, 0.9).beginPath().moveTo(x + 0.2 * T, y).lineTo(x + 0.5 * T, y + 0.35 * T).lineTo(x + 0.35 * T, y + 0.65 * T).lineTo(x + 0.7 * T, y + T).moveTo(x + 0.5 * T, y + 0.35 * T).lineTo(x + 0.9 * T, y + 0.5 * T).strokePath() }
      g.lineStyle(4, INK, 1).strokeRect(b.x * T, b.y * T, b.w * T, b.h * T)
    }
    for (const [id, b] of toysOf(map, 'beam')) if (b.look) {
      const z = beamBox(map, s, id), rule = map.signals.find((r) => r.id === id), soon = !z && rule && !evaluate(rule.when, map, { ...s, time: s.time + 30 }), h = z ? b.h : 0.7 + (soon ? 0.25 + Math.sin(now * 50) * 0.06 : 0), x = (b.x - 0.1) * T, w = (b.w + 0.2) * T
      g.fillStyle(INK, 1).fillRect(x + w / 2 - 9, (b.y - 0.1) * T, 18, Math.max(0, h - 0.4) * T).fillRoundedRect(x, (b.y + h - 0.75) * T, w, 0.75 * T, 6).fillStyle(soon ? 0xff5a4a : 0x9fb0c8, 1).fillRoundedRect(x + 4, (b.y + h - 0.68) * T, w - 8, 0.42 * T, 4)
      for (let i = 0; i < b.w * 2; i++) g.fillStyle(i % 2 ? 0xffc93c : 0x23315c, 1).fillRect(x + 4 + i * (w - 8) / (b.w * 2), (b.y + h - 0.24) * T, (w - 8) / (b.w * 2), 0.17 * T)
    }
    this.balls.forEach((i, n) => {
      const o = s.balls[n]!, was = q.balls[n]!, r = map.balls![n]!.r, x = mix(was.x, o.x)
      this.spin[n] = x / r; i.setVisible(!o.lost).setPosition(x * T, (mix(was.y, o.y) - r) * T).setRotation(this.spin[n]!)
    })
    for (const [id, i] of this.veils) { const b = map.barriers[id]!; if (b.kind !== 'veil') continue; const near = s.players.some((p) => p.x > b.x - 0.2 && p.x < b.x + b.w + 0.2 && p.y > b.y && p.y - BODY_H < b.y + b.h); i.setAlpha(i.alpha + ((near ? 0.28 : 1) - i.alpha) * 0.15) }
    void COLOR
  }
}
