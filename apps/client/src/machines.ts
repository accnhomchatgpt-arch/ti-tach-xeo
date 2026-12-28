import type Phaser from 'phaser'
import { aboard, beamBox, evaluate, moverPos, plankOf, plankY, ROLES, sensorsOf, type GameState, type LevelMap, type Role } from '@trio/game-core'
import { COLOR, T } from './scene.ts'

/** Màu cho cửa và cầu không gắn với nguyên tố nào, tránh màu của ba nhân vật. */
const PLAIN = [0x9a5be8, 0xff7ac0, 0x14b3a4, 0xb5793a, 0x5b62d6, 0xe0559b], LASER = 0xd63bff, YELLOW = 0xffb91f, UNUSED = 0x9aa3ad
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
  paint('m-pole', 0.4, 2.6, 80, (c) => { c.lineCap = 'round'; c.strokeStyle = '#3a2a4a'; c.lineWidth = 0.17; c.beginPath(); c.moveTo(0.2, 2.6); c.lineTo(0.2, 0.2); c.stroke(); c.strokeStyle = '#e8e2d8'; c.lineWidth = 0.08; c.stroke(); c.beginPath(); c.arc(0.2, 0.18, 0.14, 0, 7); c.fillStyle = '#ffc93c'; c.fill() })
  paint('m-cloth', 1.2, 0.9, 80, (c) => { c.lineJoin = 'round'; c.beginPath(); c.moveTo(0.06, 0.08); c.quadraticCurveTo(0.6, 0.02, 1.12, 0.42); c.quadraticCurveTo(0.6, 0.62, 0.06, 0.82); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#23315c'; c.lineWidth = 0.07; c.stroke() })
  paint('m-badge', 1, 1.2, 80, (c) => { c.beginPath(); c.moveTo(0.35, 0.9); c.lineTo(0.5, 1.14); c.lineTo(0.65, 0.9); c.closePath(); c.fillStyle = '#23315c'; c.fill(); c.beginPath(); c.arc(0.5, 0.5, 0.46, 0, 7); c.fill() })
  paint('m-lamp', 1, 1, 80, (c) => { box(c, 0.08, 0.08, 0.84, 0.84, 0.24, '#ffffff'); c.beginPath(); c.arc(0.5, 0.5, 0.22, 0, 7); c.fillStyle = '#23315c'; c.fill(); c.beginPath(); c.arc(0.5, 0.5, 0.13, 0, 7); c.fillStyle = '#ffffff'; c.fill() })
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
  private flags: Phaser.GameObjects.Image[] = []
  private ceilings: { ids: string[]; top: number }[] = []
  private boards: Phaser.GameObjects.Graphics
  private smoke: Phaser.GameObjects.Graphics
  private back: Phaser.GameObjects.Graphics
  private wires: Phaser.GameObjects.Graphics

  constructor(private scene: Phaser.Scene) { this.back = scene.add.graphics(); this.boards = scene.add.graphics(); this.wires = scene.add.graphics().setDepth(3); this.smoke = scene.add.graphics().setDepth(7) }

  private plain: string[] = []
  private notes: { text: Phaser.GameObjects.Text; at(s: GameState): { x: number; y: number; text: string } }[] = []
  barrierColor = (id: string) => (id.startsWith('lift') ? YELLOW : COLOR[id.split('.')[1] as Role] ?? PLAIN[Math.max(0, this.plain.indexOf(id)) % PLAIN.length]!)
  colorOf = (sensor: string) => { const l = this.targets.get(sensor), t = l?.find((id) => /^door|^gate/.test(id)) ?? l?.[0]; return t ? this.barrierColor(t) : UNUSED }

  setup(map: LevelMap) {
    for (const i of this.images) i.destroy()
    for (const n of this.notes) n.text.destroy()
    this.images = []; this.crates = []; this.notes = []; this.flags = []; this.ceilings = []
    this.plain = Object.entries(map.barriers).filter(([id, b]) => (b.kind === 'door' || b.kind === 'bridge') && !COLOR[id.split('.')[1] as Role]).map(([id]) => id)
    const note = (size: number, at: (s: GameState) => { x: number; y: number; text: string }) => this.notes.push({ at, text: this.scene.add.text(0, 0, '', { fontFamily: "'Baloo 2 Variable', 'Segoe UI', system-ui, sans-serif", fontStyle: '800', fontSize: size, color: '#ffffff', stroke: '#23315c', strokeThickness: 6 }).setOrigin(0.5).setDepth(4) })
    for (const m of [this.plates, this.sticks, this.doors, this.decks, this.targets]) m.clear()
    const add = (x: number, y: number, key: string, w: number, h: number, ox = 0.5, oy = 1) => { const i = this.scene.add.image(x * T, y * T, key).setOrigin(ox, oy).setDisplaySize(w * T, h * T); this.images.push(i); return i }

    const need: Record<string, string> = {}
    const wire = (from: { id: string; by?: string }[], to: string) => { for (const s of from) { if (s.by) need[s.id] = s.by; const l = this.targets.get(s.id) ?? []; if (!l.includes(to)) l.push(to); this.targets.set(s.id, l) } }
    for (const s of map.signals) { const id = s.id.replace(/\.auto$/, ''); if (map.barriers[id]) wire(sensorsOf(s.when, map), id) }
    if (map.escape) wire(sensorsOf(map.escape.when, map), 'escape')

    for (const [id, b] of Object.entries(map.barriers)) {
      const color = this.barrierColor(id)
      if (b.kind === 'mover') { this.decks.set(id, add(b.x, b.y, 'm-deck', b.w, 0.5, 0, 0).setDepth(1)); continue }
      if (b.kind === 'beam') {
        // Đầu phát tia, và tia đổi màu theo nguyên tố.
        const back = b.dir === 'left', x = b.dir === 'down' ? b.x + b.w / 2 : back ? b.x + b.w : b.x, y = b.dir === 'down' ? b.y : b.y + b.h / 2
        add(x, y, 'm-lamp', 0.9, 0.9, 0.5, 0.5).setTint(b.element ? COLOR[b.element] : LASER).setDepth(2)
        continue
      }
      if (b.kind === 'seesaw') continue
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
    for (const q of Object.values(map.sensors)) if (q.mark) note(26, () => ({ x: q.x, y: q.y - 0.5, text: q.mark! }))
    map.crates.forEach((c, n) => { if (c.heavy) note(24, (s) => ({ x: s.crates[n]!.x, y: s.crates[n]!.y - 0.5, text: `x${c.heavy}` })) })
    // Thang máy cần đủ người thì hiện đang có mấy người.
    for (const s of map.signals) {
      const min = /"aboard":"([^"]+)","min":(\d)/.exec(JSON.stringify(s.when)), b = min && map.barriers[min[1]!]
      if (min && b?.kind === 'mover' && s.id === min[1]) note(24, (st) => { const p = moverPos(b, st.movers[min[1]!]!.at); return { x: p.x + b.w / 2, y: p.y + 0.75, text: `${Math.min(aboard(map, st, min[1]!), Number(min[2]))}/${min[2]}` } })
    }
    this.crates = map.crates.map((c) => add(c.x, c.y, 'm-crate', 1, 1).setDepth(1))

    for (const f of map.flags ?? []) { add(f.x, f.y + 0.05, 'm-pole', 0.4, 2.6); this.flags.push(add(f.x + 0.05, f.y - 0.6, 'm-cloth', 1.2, 0.9, 0, 0.5)) }
    // Mỗi cân treo trên trần: các đĩa nối nhau bằng một sợi cáp chạy qua ròng rọc. Số trên đĩa là sức nặng đang có.
    const groups = new Map<string, string[]>()
    for (const [id, b] of Object.entries(map.barriers)) if (b.kind === 'mover' && b.scale) {
      groups.set(b.scale, [...(groups.get(b.scale) ?? []), id])
      note(26, (st) => { const p = moverPos(b, st.movers[id]!.at); return { x: p.x + b.w / 2, y: p.y + 0.85, text: String(aboard(map, st, id) + (b.weight ?? 0)) } })
    }
    for (const ids of groups.values()) this.ceilings.push({ ids, top: Math.max(...ids.map((id) => { const b = map.barriers[id]!; let y = Math.floor(b.y) - 1; while (y > 0 && map.tiles[y - 1]?.[Math.floor(b.x + b.w / 2)] !== '#') y--; return Math.max(y, b.y - 9) })) + 0.3 })
    // Đường ray của thang máy, nền di chuyển, và giới hạn đẩy hộp.
    const g = this.back.clear()
    for (const b of Object.values(map.barriers)) if (b.kind === 'mover' && !b.scale) {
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
    this.drawBig(map, s, mix, q, now)
    for (const [id, i] of this.plates) { const sq = map.sensors[id]!; i.setY((sq.y + (s.held[id]!.length ? 0.2 : 0.08)) * T) }
    for (const [id, i] of this.sticks) i.setRotation(s.levers[id] ? 0.6 : -0.6)
    this.crates.forEach((i, n) => { const c = s.crates[n]!, d = q.crates[n]!; i.setVisible(!c.lost).setPosition(mix(d.x, c.x) * T, mix(d.y, c.y) * T) })

    for (const n of this.notes) { const { x, y, text } = n.at(s); n.text.setPosition(x * T, y * T); if (n.text.text !== text) n.text.setText(text) }

    // Dây năng lượng từ nút đang giữ hay cần đã gạt tới thứ nó điều khiển.
    const g = this.wires.clear()
    this.drawBeams(map, s, g, now)
    if (s.phase !== 'PLAYING') return
    for (const [id, list] of this.targets) {
      if (!(s.held[id]?.length || s.levers[id])) continue
      const from = map.sensors[id]!, faint = from.kind === 'lever'
      for (const t of list) {
        const b = map.barriers[t]
        if (!b || b.kind === 'beam') continue
        const p = b.kind === 'mover' ? moverPos(b, s.movers[t]!.at) : b, tx = p.x + b.w / 2, ty = b.kind === 'door' ? b.y + 0.4 : p.y + 0.15
        const fx = from.x, fy = from.y - 0.05, len = Math.hypot(tx - fx, ty - fy)
        g.lineStyle(4, this.barrierColor(t), faint ? 0.35 : 0.85)
        for (let d = (now * 2.4) % 0.7 - 0.7; d < len; d += 0.7) { const a = Math.max(0, d) / len, e = Math.min(len, d + 0.35) / len; if (e > a) g.lineBetween((fx + (tx - fx) * a) * T, (fy + (ty - fy) * a) * T, (fx + (tx - fx) * e) * T, (fy + (ty - fy) * e) * T) }
      }
    }
  }

  /** Cờ, cân, cầu bập bênh, khói và đèn nhịp của các màn lớn. */
  private drawBig(map: LevelMap, s: GameState, mix: (a: number, b: number) => number, q: GameState, now: number) {
    this.flags.forEach((f, n) => { const on = s.flag >= n, spot = map.flags![n]!; f.setTint(on ? 0xffc93c : 0xb8c0cc).setY((spot.y - (on ? 2.05 : 0.65)) * T).setScale(f.scaleY * (on ? 1 + Math.sin(now * 5 + n) * 0.06 : 0.8), f.scaleY) })
    const g = this.boards.clear()
    for (const { ids, top } of this.ceilings) {
      const at = ids.map((id) => { const b = map.barriers[id]!; const p = b.kind === 'mover' ? moverPos(b, mix(q.movers[id]!.at, s.movers[id]!.at)) : b; return { x: p.x + b.w / 2, y: p.y, w: b.w } })
      for (const [w, c] of [[7, 0x3a2a4a], [3, 0xe8c27a]] as const) {
        g.lineStyle(w, c, 1).lineBetween(at[0]!.x * T, top * T, at.at(-1)!.x * T, top * T)
        for (const p of at) { g.lineBetween(p.x * T, top * T, p.x * T, (p.y - 1.9) * T); for (const d of [-1, 1]) g.lineBetween(p.x * T, (p.y - 1.9) * T, (p.x + d * (p.w / 2 - 0.2)) * T, p.y * T) }
      }
      for (const p of at) g.fillStyle(0x3a2a4a, 1).fillCircle(p.x * T, top * T, 0.34 * T).fillStyle(0xf2b13c, 1).fillCircle(p.x * T, top * T, 0.22 * T)
    }
    for (const [id, b] of Object.entries(map.barriers)) if (b.kind === 'seesaw') {
      const k = plankOf(b, mix(q.movers[id]!.at, s.movers[id]!.at)), x1 = b.x + b.w, locked = s.signals[id]?.on
      const slab = (up: number, down: number, inset: number, color: number) => { g.fillStyle(color, 1).beginPath().moveTo((b.x + inset) * T, (plankY(k, b.x) + up) * T).lineTo((x1 - inset) * T, (plankY(k, x1) + up) * T).lineTo((x1 - inset) * T, (plankY(k, x1) + down) * T).lineTo((b.x + inset) * T, (plankY(k, b.x) + down) * T).closePath().fillPath() }
      g.fillStyle(0x3a2a4a, 1).fillTriangle(k.px * T, (b.y + 0.2) * T, (k.px - 1) * T, (b.y + 2) * T, (k.px + 1) * T, (b.y + 2) * T)
      slab(0, 0.46, 0, 0x6b3d15); slab(0.06, 0.38, 0.06, 0xf2b13c); slab(0.08, 0.16, 0.1, 0xffe08a)
      g.fillStyle(0x3a2a4a, 1).fillCircle(k.px * T, (b.y + 0.25) * T, 0.3 * T).fillStyle(locked ? 0x7ed957 : 0xffffff, 1).fillCircle(k.px * T, (b.y + 0.25) * T, 0.17 * T)
    }
    // Đèn nhịp: vòng vơi dần cho biết còn bao lâu để các bạn nhấn theo.
    for (const r of map.signals) if (r.mode === 'pulse') for (const { id } of sensorsOf(r.when, map)) {
      const p = map.sensors[id]!, left = s.signals[r.id]!.on ? s.signals[r.id]!.t / ((r.seconds ?? 1) * 60) : 0, x = p.x * T, y = (p.y - 2.1) * T
      g.lineStyle(7, 0x23315c, 0.75).strokeCircle(x, y, 0.32 * T)
      if (left) g.lineStyle(7, 0xffc93c, 1).beginPath().arc(x, y, 0.32 * T, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2).strokePath()
    }
    const f = this.smoke.clear()
    if (s.fog === null) return
    const y = (q.fog === null ? s.fog : mix(q.fog, s.fog)) * T, W = map.tiles[0]!.length, H = map.tiles.length * T
    for (const [lift, color, alpha] of [[-10, 0xc79bff, 0.3], [6, 0x8b4fe0, 0.45], [26, 0x5a22b0, 0.5]] as const) {
      f.fillStyle(color, alpha).beginPath().moveTo(0, H)
      for (let x = 0; x <= W; x += 0.5) f.lineTo(x * T, Math.min(H, y + lift + Math.sin(x * 1.3 + now * 1.7 + lift) * 7 + Math.sin(x * 0.5 - now) * 5))
      f.lineTo(W * T, H).closePath().fillPath()
    }
  }

  private drawBeams(map: LevelMap, s: GameState, g: Phaser.GameObjects.Graphics, now: number) {
    for (const [id, b] of Object.entries(map.barriers)) {
      if (b.kind !== 'beam') continue
      const color = b.element ? COLOR[b.element] : LASER, z = beamBox(map, s, id)
      if (z) {
        const down = b.dir === 'down', cx = (z.x + z.w / 2) * T, cy = (z.y + z.h / 2) * T, wide = (down ? z.w : z.h) * T, beat = 1 + Math.sin(now * 18) * 0.12
        const strip = (k: number, tint: number, alpha: number) => { const t = wide * k * beat; g.fillStyle(tint, alpha); if (down) g.fillRect(cx - t / 2, z.y * T, t, z.h * T); else g.fillRect(z.x * T, cy - t / 2, z.w * T, t) }
        strip(2, color, 0.22); strip(1.1, color, 0.85); strip(0.4, 0xffffff, 0.95)
        const ex = down ? cx : (b.dir === 'right' ? z.x + z.w : z.x) * T, ey = down ? (z.y + z.h) * T : cy
        g.fillStyle(color, 0.5).fillCircle(ex, ey, T * 0.3 * beat).fillStyle(0xffffff, 0.9).fillCircle(ex, ey, T * 0.14 * beat)
        continue
      }
      // Tia đang tắt: vệt mờ cho biết đường đi; sắp bật lại thì nhấp nháy báo trước.
      const rule = map.signals.find((r) => r.id === id), text = JSON.stringify(rule?.when ?? null)
      if (text === '{"all":[]}') continue
      const soon = rule && !evaluate(rule.when, map, { ...s, time: s.time + 24 }), x = (b.x + b.w / 2) * T, y = (b.y + b.h / 2) * T
      g.lineStyle(soon ? 5 : 3, color, soon ? 0.45 + Math.sin(now * 40) * 0.35 : 0.22)
      if (b.dir === 'down') g.lineBetween(x, b.y * T, x, (b.y + b.h) * T); else g.lineBetween(b.x * T, y, (b.x + b.w) * T, y)
    }
  }
}
