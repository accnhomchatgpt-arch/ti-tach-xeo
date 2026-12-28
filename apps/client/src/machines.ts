import type Phaser from 'phaser'
import { moverPos, ROLES, sensorsOf, type GameState, type LevelMap, type Role } from '@trio/game-core'
import { COLOR, T } from './scene.ts'

const PURPLE = 0x9a5be8, YELLOW = 0xffb91f, UNUSED = 0x9aa3ad
type Paint = (key: string, w: number, h: number, px: number, fn: (c: CanvasRenderingContext2D) => void) => void

/** Hình các cơ chế, vẽ trắng xám để nhuộm màu theo đường dây. */
export function paintMachines(paint: Paint) {
  const box = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, line = '#3a2a4a') => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.lineWidth = 0.06; c.stroke() }
  paint('m-plate', 1.4, 0.4, 80, (c) => { box(c, 0.05, 0.05, 1.3, 0.5, 0.14, '#ffffff'); c.fillStyle = '#ffffff'; c.fillRect(0.2, 0.1, 1, 0.07); c.fillStyle = '#0000002e'; c.fillRect(0.08, 0.25, 1.24, 0.15) })
  paint('m-base', 1, 0.4, 80, (c) => { box(c, 0.12, 0.08, 0.76, 0.5, 0.16, '#b7a58f'); c.fillStyle = '#ffffff50'; c.fillRect(0.25, 0.13, 0.5, 0.06) })
  paint('m-stick', 0.4, 1, 80, (c) => { c.lineCap = 'round'; c.strokeStyle = '#3a2a4a'; c.lineWidth = 0.17; c.beginPath(); c.moveTo(0.2, 0.95); c.lineTo(0.2, 0.25); c.stroke(); c.strokeStyle = '#e8e2d8'; c.lineWidth = 0.08; c.stroke(); c.beginPath(); c.arc(0.2, 0.2, 0.15, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#3a2a4a'; c.lineWidth = 0.05; c.stroke() })
  paint('m-door', 1, 1, 80, (c) => {
    c.fillStyle = '#3a2a4a'; c.fillRect(0.08, 0, 0.84, 1); c.fillStyle = '#ffffff'; c.fillRect(0.14, 0, 0.72, 1)
    c.fillStyle = '#0000001f'; c.fillRect(0.6, 0, 0.26, 1); c.fillStyle = '#00000038'; c.fillRect(0.14, 0.94, 0.72, 0.06)
    c.beginPath(); c.arc(0.5, 0.47, 0.15, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#3a2a4a66'; c.lineWidth = 0.06; c.stroke()
  })
  paint('m-bridge', 1, 0.4, 80, (c) => { box(c, 0.02, 0.04, 0.96, 0.3, 0.08, '#ffffff'); c.fillStyle = '#00000022'; c.fillRect(0.06, 0.2, 0.88, 0.11) })
  paint('m-deck', 3, 0.5, 80, (c) => { box(c, 0.04, 0.04, 2.92, 0.34, 0.12, '#f2b13c', '#6b3d15'); c.fillStyle = '#ffe08a'; c.fillRect(0.14, 0.08, 2.72, 0.08); c.fillStyle = '#6b3d15'; for (const x of [0.35, 1.5, 2.65]) { c.beginPath(); c.arc(x, 0.25, 0.055, 0, 7); c.fill() } })
  paint('m-badge', 1, 1.2, 80, (c) => { c.beginPath(); c.moveTo(0.35, 0.9); c.lineTo(0.5, 1.14); c.lineTo(0.65, 0.9); c.closePath(); c.fillStyle = '#23315c'; c.fill(); c.beginPath(); c.arc(0.5, 0.5, 0.46, 0, 7); c.fill() })
  paint('m-crate', 1, 1, 80, (c) => {
    box(c, 0.03, 0.03, 0.94, 0.94, 0.08, '#d99b4e', '#6b3d15'); c.strokeStyle = '#8a551f'; c.lineWidth = 0.13; c.beginPath(); c.moveTo(0.17, 0.83); c.lineTo(0.83, 0.17); c.stroke()
    c.strokeStyle = '#e8b063'; c.lineWidth = 0.13; c.strokeRect(0.12, 0.12, 0.76, 0.76); c.strokeStyle = '#6b3d15'; c.lineWidth = 0.03; c.strokeRect(0.19, 0.19, 0.62, 0.62)
  })
}

/**
 * Vẽ mọi cơ chế từ GameState. Nút và cần mang màu của thứ mà nó điều khiển trong cấu hình hiện tại,
 * nên cùng một nút có thể đổi màu giữa chế độ 2 và 3 người. Thứ không dùng thì mờ xám.
 */
export class Machines {
  private images: Phaser.GameObjects.Image[] = []
  private plates = new Map<string, Phaser.GameObjects.Image>()
  private sticks = new Map<string, Phaser.GameObjects.Image>()
  private doors = new Map<string, Phaser.GameObjects.Image[]>()
  private decks = new Map<string, Phaser.GameObjects.Image>()
  private crates: Phaser.GameObjects.Image[] = []
  private targets = new Map<string, string[]>()
  private back: Phaser.GameObjects.Graphics
  private wires: Phaser.GameObjects.Graphics

  constructor(private scene: Phaser.Scene) { this.back = scene.add.graphics(); this.wires = scene.add.graphics().setDepth(3) }

  barrierColor = (id: string) => (id.startsWith('lift') ? YELLOW : COLOR[id.split('.')[1] as Role] ?? PURPLE)
  colorOf = (sensor: string) => { const l = this.targets.get(sensor), t = l?.find((id) => /^door|^gate/.test(id)) ?? l?.[0]; return t ? this.barrierColor(t) : UNUSED }

  setup(map: LevelMap) {
    for (const i of this.images) i.destroy()
    this.images = []; this.crates = []
    for (const m of [this.plates, this.sticks, this.doors, this.decks, this.targets]) m.clear()
    const add = (x: number, y: number, key: string, w: number, h: number, ox = 0.5, oy = 1) => { const i = this.scene.add.image(x * T, y * T, key).setOrigin(ox, oy).setDisplaySize(w * T, h * T); this.images.push(i); return i }

    const need: Record<string, string> = {}
    const wire = (from: { id: string; by?: string }[], to: string) => { for (const s of from) { if (s.by) need[s.id] = s.by; const l = this.targets.get(s.id) ?? []; if (!l.includes(to)) l.push(to); this.targets.set(s.id, l) } }
    for (const s of map.signals) { const id = s.id.replace(/\.auto$/, ''); if (map.barriers[id]) wire(sensorsOf(s.when, map), id) }
    if (map.escape) wire(sensorsOf(map.escape.when, map), 'escape')

    for (const [id, b] of Object.entries(map.barriers)) {
      const color = this.barrierColor(id)
      if (b.kind === 'mover') { this.decks.set(id, add(b.x, b.y, 'm-deck', b.w, 0.5, 0, 0).setDepth(1)); continue }
      const cells = b.kind === 'door' ? b.h : b.w
      this.doors.set(id, Array.from({ length: cells }, (_, n) => b.kind === 'door' ? add(b.x + 0.5, b.y, 'm-door', 1, 1, 0.5, 0).setTint(color).setDepth(1).setData('n', n) : add(b.x + n, b.y - 0.04, 'm-bridge', 1, 0.4, 0, 0).setTint(color).setDepth(2)))
    }
    for (const [id, q] of Object.entries(map.sensors)) {
      const color = this.colorOf(id), alpha = this.targets.has(id) ? 1 : 0.5
      if (q.kind === 'plate') this.plates.set(id, add(q.x, q.y + 0.08, 'm-plate', 1.4, 0.4).setTint(color).setAlpha(alpha).setDepth(1))
      else { this.sticks.set(id, add(q.x, q.y - 0.1, 'm-stick', 0.4, 1, 0.5, 0.95).setTint(color).setAlpha(alpha).setDepth(1)); add(q.x, q.y + 0.06, 'm-base', 1, 0.4).setAlpha(alpha).setDepth(1) }
      // Nút chỉ nhận một nhân vật thì có biểu tượng nguyên tố phía trên.
      const by = need[id] as Role | undefined
      if (by && ROLES.includes(by)) { add(q.x, q.y - 1.6, 'm-badge', 0.95, 1.14).setDepth(1); add(q.x, q.y - 2.27, `gem-${by}`, 0.62, 0.62, 0.5, 0.5).setDepth(1) }
    }
    this.crates = map.crates.map((c) => add(c.x, c.y, 'm-crate', 1, 1).setDepth(1))

    // Đường ray của thang máy, nền di chuyển, và giới hạn đẩy hộp.
    const g = this.back.clear()
    for (const b of Object.values(map.barriers)) if (b.kind === 'mover') {
      const ends = b.x === b.to.x ? [0.35, b.w - 0.35].map((d) => [b.x + d, b.y, b.x + d, b.to.y]) : [[b.x + b.w / 2, b.y + 0.35, b.to.x + b.w / 2, b.to.y + 0.35]]
      for (const [x0, y0, x1, y1] of ends as number[][]) { g.lineStyle(5, 0x6b3d15, 0.35).lineBetween(x0! * T, y0! * T, x1! * T, y1! * T); g.lineStyle(2, 0xfff3d6, 0.6).lineBetween(x0! * T, y0! * T, x1! * T, y1! * T) }
    }
    for (const c of map.crates) if (c.min !== undefined && c.max !== undefined) for (const x of [c.min - 0.5, c.max + 0.5]) g.fillStyle(0x6b3d15, 1).fillRoundedRect((x - 0.09) * T, (c.y - 0.16) * T, 0.18 * T, 0.2 * T, 3)
  }

  draw(map: LevelMap, s: GameState, q: GameState, k: number, now: number) {
    const mix = (a: number, b: number) => (Math.abs(a - b) > 0.3 ? b : a + (b - a) * k)
    for (const [id, list] of this.doors) {
      const on = s.barriers[id]!, b = map.barriers[id]!
      if (b.kind === 'door') {
        // Cửa rút dần lên trần, chừa lại một mẩu để vẫn thấy cửa ở đâu.
        const h = Math.max(0.3, b.h * (1 - on)) / list.length
        for (const [n, i] of list.entries()) i.setPosition((b.x + 0.5) * T, (b.y + n * h) * T).setDisplaySize(T, h * T + 0.5)
      } else for (const [n, i] of list.entries()) i.setAlpha(on > 0 ? 0.35 + on * 0.65 : 0.16 + Math.sin(now * 2 + n) * 0.04).setDisplaySize((on > 0 ? 1 : 0.55) * T, 0.4 * T)
    }
    for (const [id, i] of this.decks) { const b = map.barriers[id]!; if (b.kind === 'mover') { const p = moverPos(b, mix(q.movers[id]!.at, s.movers[id]!.at)); i.setPosition(p.x * T, p.y * T) } }
    for (const [id, i] of this.plates) { const sq = map.sensors[id]!; i.setY((sq.y + (s.held[id]!.length ? 0.2 : 0.08)) * T) }
    for (const [id, i] of this.sticks) i.setRotation(s.levers[id] ? 0.6 : -0.6)
    this.crates.forEach((i, n) => { const c = s.crates[n]!, d = q.crates[n]!; i.setVisible(!c.lost).setPosition(mix(d.x, c.x) * T, mix(d.y, c.y) * T) })

    // Dây năng lượng từ nút đang giữ hay cần đã gạt tới thứ nó điều khiển.
    const g = this.wires.clear()
    if (s.phase !== 'PLAYING') return
    for (const [id, list] of this.targets) {
      if (!(s.held[id]?.length || s.levers[id])) continue
      const from = map.sensors[id]!, faint = from.kind === 'lever'
      for (const t of list) {
        const b = map.barriers[t]
        if (!b) continue
        const p = b.kind === 'mover' ? moverPos(b, s.movers[t]!.at) : b, tx = p.x + b.w / 2, ty = b.kind === 'door' ? b.y + 0.4 : p.y + 0.15
        const fx = from.x, fy = from.y - 0.05, len = Math.hypot(tx - fx, ty - fy)
        g.lineStyle(4, this.barrierColor(t), faint ? 0.35 : 0.85)
        for (let d = (now * 2.4) % 0.7 - 0.7; d < len; d += 0.7) { const a = Math.max(0, d) / len, e = Math.min(len, d + 0.35) / len; if (e > a) g.lineBetween((fx + (tx - fx) * a) * T, (fy + (ty - fy) * a) * T, (fx + (tx - fx) * e) * T, (fy + (ty - fy) * e) * T) }
      }
    }
  }
}
