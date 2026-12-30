import type Phaser from 'phaser'
import { aboard, beamBox, CRUMBLE_GONE, evaluate, lightPath, magnetAt, moverPos, plankOf, plankY, ROLES, sensorsOf, type GameState, type LevelMap, type Role } from '@trio/game-core'
import { COLOR, T } from './scene.ts'
import { drawTerrain } from './scenery.ts'
import { paintToys, ToyArt } from './toy-art.ts'

/** Màu cho cửa và cầu không gắn với nguyên tố nào, tránh màu của ba nhân vật. */
const PLAIN = [0x9a5be8, 0xff7ac0, 0x14b3a4, 0xb5793a, 0x5b62d6, 0xe0559b], MORE = [0x2c3e70, 0xf7f3ea, 0x8e2457, 0x9a962a, 0xffb39c, 0x2f6b4f], LASER = 0xd63bff, LIGHT = 0xffd84a, STONE = 0xd8c3a0, YELLOW = 0xffb91f, UNUSED = 0x9aa3ad
type Paint = (key: string, w: number, h: number, px: number, fn: (c: CanvasRenderingContext2D) => void) => void

const WIRED = new Set(['door', 'bridge', 'mover', 'mirror', 'seesaw', 'spring', 'ice', 'magnet', 'cabin', 'wind', 'gravity', 'tank', 'lamp', 'warp', 'hand', 'tramp', 'belt'])
const TINTED = new Set(['magnet', 'cabin', 'wind', 'gravity', 'tank', 'lamp', 'warp', 'hand'])
/** Hình các cơ chế, vẽ trắng xám để nhuộm màu theo đường dây. */
export function paintMachines(paint: Paint) {
  paintToys(paint)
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
  paint('m-sign', 3, 1.6, 80, (c) => { box(c, 0.05, 0.05, 2.9, 1.5, 0.22, '#c98d4a', '#6b3d15'); box(c, 0.2, 0.2, 2.6, 1.2, 0.14, '#fff6dc', '#8a551f') })
  paint('m-badge', 1, 1.2, 80, (c) => { c.beginPath(); c.moveTo(0.35, 0.9); c.lineTo(0.5, 1.14); c.lineTo(0.65, 0.9); c.closePath(); c.fillStyle = '#23315c'; c.fill(); c.beginPath(); c.arc(0.5, 0.5, 0.46, 0, 7); c.fill() })
  paint('m-lamp', 1, 1, 80, (c) => { box(c, 0.08, 0.08, 0.84, 0.84, 0.24, '#ffffff'); c.beginPath(); c.arc(0.5, 0.5, 0.22, 0, 7); c.fillStyle = '#23315c'; c.fill(); c.beginPath(); c.arc(0.5, 0.5, 0.13, 0, 7); c.fillStyle = '#ffffff'; c.fill() })
  paint('m-sun', 1, 1, 80, (c) => { box(c, 0.08, 0.08, 0.84, 0.84, 0.24, '#fff6d8'); c.beginPath(); c.arc(0.5, 0.5, 0.26, 0, 7); c.fillStyle = '#ffc93c'; c.fill(); c.strokeStyle = '#3a2a4a'; c.lineWidth = 0.05; c.stroke(); c.beginPath(); c.arc(0.44, 0.44, 0.08, 0, 7); c.fillStyle = '#ffffff'; c.fill() })
  paint('m-eye', 1, 1, 80, (c) => { c.beginPath(); c.arc(0.5, 0.5, 0.42, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#3a2a4a'; c.lineWidth = 0.07; c.stroke(); c.beginPath(); c.ellipse(0.5, 0.5, 0.3, 0.19, 0, 0, 7); c.fillStyle = '#23315c'; c.fill(); c.beginPath(); c.arc(0.5, 0.5, 0.1, 0, 7); c.fillStyle = '#ffffff'; c.fill() })
  paint('m-mirror', 0.4, 1.5, 80, (c) => { box(c, 0.06, 0.05, 0.28, 1.4, 0.12, '#ffffff'); c.beginPath(); c.roundRect(0.13, 0.15, 0.14, 1.2, 0.06); c.fillStyle = '#dff6ff'; c.fill(); c.fillStyle = '#7fc9ea'; c.fillRect(0.13, 0.6, 0.14, 0.3); c.beginPath(); c.arc(0.2, 0.75, 0.1, 0, 7); c.fillStyle = '#3a2a4a'; c.fill() })
  paint('m-spring', 2, 0.9, 80, (c) => {
    c.lineCap = c.lineJoin = 'round'
    for (const [w, col] of [[0.17, '#3a2a4a'], [0.09, '#dfe6ee']] as const) { c.strokeStyle = col; c.lineWidth = w; for (const x of [0.45, 1.15]) { c.beginPath(); c.moveTo(x, 0.84); for (let i = 0; i < 4; i++) c.lineTo(x + (i % 2 ? 0 : 0.4), 0.72 - i * 0.14); c.stroke() } }
    box(c, 0.06, 0.05, 1.88, 0.26, 0.12, '#ff6fae'); c.fillStyle = '#ffd0e6'; c.fillRect(0.2, 0.09, 1.6, 0.06)
  })
  paint('m-ring', 1, 1.1, 80, (c) => { for (const [w, col] of [[0.24, '#3a2a4a'], [0.14, '#ffc93c']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0.5, 0.62, 0.33, 0, 7); c.stroke() } c.strokeStyle = '#fff3b0'; c.lineWidth = 0.05; c.beginPath(); c.arc(0.5, 0.62, 0.35, 3.4, 4.6); c.stroke() })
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
  private mirrors = new Map<string, Phaser.GameObjects.Image>()
  private eyes = new Map<string, Phaser.GameObjects.Image>()
  private targets = new Map<string, string[]>()
  private flags: Phaser.GameObjects.Image[] = []
  private ceilings: { ids: string[]; top: number }[] = []
  private boards: Phaser.GameObjects.Graphics
  private smoke: Phaser.GameObjects.Graphics
  private signs: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[] = []
  private back: Phaser.GameObjects.Graphics
  private wires: Phaser.GameObjects.Graphics

  private springs = new Map<string, Phaser.GameObjects.Image>()
  private rings = new Map<string, Phaser.GameObjects.Image>()
  /** Bệ vừa bật ai đó: nảy lên một lát. */
  private boing = new Map<string, number>()
  bounce(map: LevelMap, x: number, y: number) { for (const [id, b] of Object.entries(map.barriers)) if (b.kind === 'spring' && Math.abs(b.y - y) < 0.5 && x > b.x - 0.3 && x < b.x + b.w + 0.3) this.boing.set(id, 0.35) }

  readonly toys: ToyArt
  constructor(private scene: Phaser.Scene & { paint: Paint }) { this.toys = new ToyArt(scene); this.back = scene.add.graphics(); this.boards = scene.add.graphics(); this.wires = scene.add.graphics().setDepth(3); this.smoke = scene.add.graphics().setDepth(7) }

  private plain: string[] = []
  /** Bản đồ nhiều tầng có nhiều cửa hơn nên thêm màu, để không cửa nào trùng nhau. */
  private palette = PLAIN
  private notes: { text: Phaser.GameObjects.Text; at(s: GameState): { x: number; y: number; text: string } }[] = []
  barrierColor = (id: string) => (id.startsWith('lift') ? YELLOW : COLOR[id.split('.')[1] as Role] ?? this.palette[Math.max(0, this.plain.indexOf(id)) % this.palette.length]!)
  colorOf = (sensor: string) => { const l = this.targets.get(sensor), t = l?.find((id) => /^door|^gate/.test(id)) ?? l?.[0]; return t ? this.barrierColor(t) : UNUSED }

  setup(map: LevelMap) {
    for (const i of this.images) i.destroy()
    for (const n of this.notes) n.text.destroy()
    for (const p of this.signs) p.destroy()
    this.signs = []
    this.images = []; this.crates = []; this.notes = []; this.flags = []; this.ceilings = []
    this.plain = Object.entries(map.barriers).filter(([id, b]) => ((b.kind === 'door' && !b.crack) || TINTED.has(b.kind) || b.kind === 'mirror' || (b.kind === 'bridge' && !b.crumble)) && !COLOR[id.split('.')[1] as Role]).map(([id]) => id)
    const note = (size: number, at: (s: GameState) => { x: number; y: number; text: string }) => this.notes.push({ at, text: this.scene.add.text(0, 0, '', { fontFamily: "'Baloo 2 Variable', 'Segoe UI', system-ui, sans-serif", fontStyle: '800', fontSize: size, color: '#ffffff', stroke: '#23315c', strokeThickness: 6 }).setOrigin(0.5).setDepth(4) })
    for (const m of [this.plates, this.sticks, this.doors, this.decks, this.targets, this.mirrors, this.eyes, this.springs, this.rings, this.boing]) m.clear()
    const add = (x: number, y: number, key: string, w: number, h: number, ox = 0.5, oy = 1) => { const i = this.scene.add.image(x * T, y * T, key).setOrigin(ox, oy).setDisplaySize(w * T, h * T); this.images.push(i); return i }

    const need: Record<string, string> = {}
    const wire = (from: { id: string; by?: string }[], to: string) => { for (const s of from) { if (s.by) need[s.id] = s.by; const l = this.targets.get(s.id) ?? []; if (!l.includes(to)) l.push(to); this.targets.set(s.id, l) } }
    const vast = (map.tiles.length > 50 && map.tiles[0]!.length > 90) || (map.areas?.length ?? 0) >= 6
    this.palette = vast ? [...PLAIN, ...MORE] : PLAIN
    // Bản đồ nhiều tầng: thứ mà nút điều khiển trực tiếp được xếp trước, để nút mang đúng màu của nó.
    if (vast) for (const s of map.signals) if (map.barriers[s.id]) wire(sensorsOf(s.when, { ...map, signals: [] }), s.id)
    for (const s of map.signals) { const id = s.id.replace(/\.(auto|hook|right|left|back)$/, ''); if (map.barriers[id]) wire(sensorsOf(s.when, map), id) }
    for (const [id, b] of Object.entries(map.barriers)) if (b.kind === 'cabin') { const r = map.signals.find((q) => q.id === b.drive); if (r) wire(sensorsOf(r.when, map), id) }
    this.toys.setup(map, this.barrierColor)
    if (map.escape) wire(sensorsOf(map.escape.when, map), 'escape')

    for (const [id, b] of Object.entries(map.barriers)) {
      const color = this.barrierColor(id)
      if (b.kind === 'mover') { this.decks.set(id, add(b.x, b.y, 'm-deck', b.w, 0.5, 0, 0).setDepth(1)); continue }
      if (b.kind === 'beam') {
        if (b.look) continue
        // Đầu phát tia, và tia đổi màu theo nguyên tố.
        const back = b.dir === 'left', x = b.dir === 'down' ? b.x + b.w / 2 : back ? b.x + b.w : b.x, y = b.dir === 'down' ? b.y : b.y + b.h / 2
        add(x, y, 'm-lamp', 0.9, 0.9, 0.5, 0.5).setTint(b.element ? COLOR[b.element] : LASER).setDepth(2)
        continue
      }
      if (b.kind === 'seesaw' || b.kind === 'ramp' || b.kind === 'ice') continue
      if (b.kind === 'spring') { this.springs.set(id, add(b.x + b.w / 2, b.y + 0.08, 'm-spring', b.w, 0.7).setDepth(2)); continue }
      if (b.kind === 'ring') { this.rings.set(id, add(b.x, b.y - 0.1, 'm-ring', 0.9, 1, 0.5, 0.5).setDepth(3)); continue }
      if (b.kind === 'bridge' && b.fake) {
        // Sàn giả vẽ bằng đúng nét của đất thật, chỉ lộ ra vết nứt mảnh cho người tinh mắt.
        const solid = { ...map, tiles: map.tiles.map((r, y) => (y >= b.y && y < b.y + b.h ? r.slice(0, b.x) + '#'.repeat(b.w) + r.slice(b.x + b.w) : r)) }
        this.doors.set(id, Array.from({ length: b.w }, (_, n) => {
          const key = `terrain-${id}-${n}`
          if (!this.scene.textures.exists(key)) this.scene.paint(key, 1, 1.3, 48, (c) => {
            c.translate(-b.x - n, 0.3 - b.y); drawTerrain(c, solid, { x: b.x + n, y: b.y, w: 1, h: 1 })
            if (b.crumble) { c.strokeStyle = '#4a2a10b0'; c.lineWidth = 0.055; c.lineJoin = 'round'; c.beginPath(); c.moveTo(b.x + n + 0.3, b.y + 0.05); c.lineTo(b.x + n + 0.5, b.y + 0.32); c.lineTo(b.x + n + 0.36, b.y + 0.55); c.lineTo(b.x + n + 0.6, b.y + 0.95); c.moveTo(b.x + n + 0.5, b.y + 0.32); c.lineTo(b.x + n + 0.75, b.y + 0.5); c.stroke() }
          })
          return add(b.x + n, b.y - 0.3, key, 1.01, 1.3, 0, 0).setDepth(0).setData('n', n)
        }))
        continue
      }
      if (b.kind === 'light') { add(b.x + 0.5, b.y + 0.5, 'm-sun', 1.1, 1.1, 0.5, 0.5).setDepth(4); continue }
      if (b.kind === 'mirror') { this.mirrors.set(id, add(b.x + 0.5, b.y + 0.5, 'm-mirror', 0.4, 1.5, 0.5, 0.5).setTint(color).setDepth(4)); continue }
      if ((b.kind !== 'door' && b.kind !== 'bridge') || (b.kind === 'door' && b.crack)) continue
      const cells = b.kind === 'door' ? b.h : b.w, shade = b.lit === 'light' ? 0xffe08a : b.lit === 'dark' ? 0x8a7af0 : b.kind === 'bridge' && b.crumble ? STONE : color
      if (b.bear) note(22, () => ({ x: b.x + b.w / 2, y: b.y + 0.8, text: `tối đa ${b.bear} người` }))
      this.doors.set(id, Array.from({ length: cells }, (_, n) => b.kind === 'door' ? add(b.x + 0.5, b.y, 'm-door', 1, 1, 0.5, 0).setTint(color).setDepth(1).setData('n', n) : add(b.x + n, b.y - 0.04, 'm-bridge', 1, 0.4, 0, 0).setTint(shade).setDepth(2)))
    }
    for (const [id, q] of Object.entries(map.sensors)) {
      const color = this.colorOf(id), alpha = this.targets.has(id) ? 1 : 0.5
      if (q.kind === 'eye') { this.eyes.set(id, add(q.x, q.y - 0.5, 'm-eye', 1, 1, 0.5, 0.5).setTint(color).setDepth(4)); continue }
      if (q.kind === 'zone') continue
      if (q.up) { this.plates.set(id, add(q.x, q.y - 0.08, 'm-plate', 1.4, 0.4, 0.5, 0).setFlipY(true).setTint(color).setAlpha(alpha).setDepth(1)); continue }
      if (q.kind === 'plate') this.plates.set(id, add(q.x, q.y + 0.08, 'm-plate', 1.4, 0.4).setTint(color).setAlpha(alpha).setDepth(1))
      else { this.sticks.set(id, add(q.x, q.y - 0.1, 'm-stick', 0.4, 1, 0.5, 0.95).setTint(color).setAlpha(alpha).setDepth(1)); add(q.x, q.y + 0.06, 'm-base', 1, 0.4).setAlpha(alpha).setDepth(1) }
      // Nút chỉ nhận một nhân vật thì có biểu tượng nguyên tố phía trên.
      const by = need[id] as Role | undefined
      if (by && ROLES.includes(by)) { add(q.x, q.y - 1.6, 'm-badge', 0.95, 1.14).setDepth(1); add(q.x, q.y - 2.27, `gem-${by}`, 0.62, 0.62, 0.5, 0.5).setDepth(1) }
    }
    for (const b of Object.values(map.boards ?? {})) if (b.mark) {
      const text = this.scene.add.text(b.x * T, b.y * T, b.mark, { fontFamily: "'Baloo 2 Variable', 'Segoe UI Symbol', 'Segoe UI', system-ui, sans-serif", fontStyle: '800', fontSize: 30, color: '#23315c' }).setOrigin(0.5).setDepth(1)
      this.signs.push(this.scene.add.image(b.x * T, b.y * T, 'm-sign').setDisplaySize(Math.max(1.5 * T, text.width + 56), 1.3 * T).setDepth(0), text)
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
    for (const ids of groups.values()) this.ceilings.push({ ids, top: Math.max(...ids.map((id) => { const b = map.barriers[id]!; if (b.kind !== 'mover') return 0; let y = Math.floor(b.y) - 1; while (y > 0 && map.tiles[y - 1]?.[Math.floor(b.x + b.w / 2)] !== '#') y--; return Math.max(y, b.y - 9) })) + 0.3 })
    // Đường ray của thang máy, nền di chuyển, và giới hạn đẩy hộp.
    const g = this.back.clear()
    for (const b of Object.values(map.barriers)) if (b.kind === 'mover' && !b.scale && !b.swing && !b.orbit) {
      const ends = b.x === b.to.x ? [0.35, b.w - 0.35].map((d) => [b.x + d, b.y, b.x + d, b.to.y]) : [[b.x + b.w / 2, b.y + 0.35, b.to.x + b.w / 2, b.to.y + 0.35]]
      for (const [x0, y0, x1, y1] of ends as number[][]) { g.lineStyle(5, 0x6b3d15, 0.35).lineBetween(x0! * T, y0! * T, x1! * T, y1! * T); g.lineStyle(2, 0xfff3d6, 0.6).lineBetween(x0! * T, y0! * T, x1! * T, y1! * T) }
    }
    // Băng: lớp mặt trong, có vệt sáng và tuyết rủ xuống mép.
    for (const b of Object.values(map.barriers)) if (b.kind === 'ice') {
      const x = b.x * T, y = b.y * T, w = b.w * T
      g.fillStyle(0x9adcf7, 1).fillRect(x, y - 2, w, 0.36 * T); g.fillStyle(0xeafaff, 1).fillRect(x, y - 3, w, 0.12 * T)
      for (let i = 0; i < b.w * 2; i++) { const l = (0.22 + ((i * 7) % 5) * 0.07) * T; g.fillStyle(0x9adcf7, 1).fillTriangle(x + i * T / 2, y + 0.3 * T, x + (i + 1) * T / 2, y + 0.3 * T, x + (i + 0.5) * T / 2, y + 0.3 * T + l) }
      g.lineStyle(3, 0xffffff, 0.9); for (let i = 0; i < b.w; i++) g.lineBetween(x + (i + 0.25) * T, y + 0.27 * T, x + (i + 0.45) * T, y + 0.13 * T)
    }
    // Bánh xe quay: vành và nan; buồng do phần nền di chuyển vẽ.
    const hubs = new Set<string>()
    for (const b of Object.values(map.barriers)) if (b.kind === 'mover' && b.orbit) {
      const { x, y, r } = b.orbit, key = `${x},${y},${r}`
      if (hubs.has(key)) continue
      hubs.add(key); for (const [w, c, a] of [[13, 0x3a2a4a, 0.8], [6, 0xff9ec7, 0.95]] as const) g.lineStyle(w, c, a).strokeCircle(x * T, y * T, r * T)
    }
    // Dốc: một khối đất hình tam giác, có cỏ trên mặt.
    for (const b of Object.values(map.barriers)) if (b.kind === 'ramp') {
      const x0 = b.x * T, x1 = (b.x + b.w) * T, y0 = b.y * T, y1 = (b.y - b.rise) * T, base = Math.max(y0, y1), slab = (up: number, down: number, color: number) => g.fillStyle(color, 1).beginPath().moveTo(x0, y0 + up * T).lineTo(x1, y1 + up * T).lineTo(x1, Math.min(base, y1 + down * T)).lineTo(x0, Math.min(base, y0 + down * T)).closePath().fillPath()
      slab(0, 99, 0xd59c58); slab(0, 0.24, 0x3f9e3f); slab(0, 0.11, 0x7ed957)
    }
    for (const c of map.crates) if (c.min !== undefined && c.max !== undefined) for (const x of [c.min - 0.5, c.max + 0.5]) g.fillStyle(0x6b3d15, 1).fillRoundedRect((x - 0.09) * T, (c.y - 0.16) * T, 0.18 * T, 0.2 * T, 3)
  }

  draw(map: LevelMap, s: GameState, q: GameState, k: number, now: number) {
    const mix = (a: number, b: number) => (Math.abs(a - b) > 0.3 ? b : a + (b - a) * k)
    for (const [id, list] of this.doors) {
      const on = s.barriers[id]!, b = map.barriers[id]!
      if (b.kind === 'bridge' && b.fake && !b.crumble) { for (const i of list) i.setAlpha(on > 0.5 ? 1 : 0); continue }
      if (b.kind === 'door') {
        // Cửa rút dần lên trần, chừa lại một mẩu để vẫn thấy cửa ở đâu.
        const h = Math.max(0.3, b.h * (1 - on)) / list.length
        for (const [n, i] of list.entries()) i.setPosition((b.x + 0.5) * T, (b.y + n * h) * T).setDisplaySize(T, h * T + 0.5)
      } else if (b.kind === 'bridge' && b.crumble) {
        // Đang rung: sắp mất. Mất rồi thì còn vệt mờ cho biết chỗ nó sẽ hiện lại.
        const shake = s.movers[id]!.wait > CRUMBLE_GONE
        for (const [n, i] of list.entries()) i.setAlpha(on > 0.5 ? 1 : 0.18).setPosition((b.x + n + (shake ? Math.sin(now * 55 + n * 2) * 0.05 : 0)) * T, (b.y - 0.04 + (shake ? Math.cos(now * 47 + n) * 0.04 : 0)) * T).setY((b.y - (b.fake ? 0.3 : 0.04) + (shake ? Math.cos(now * 47 + n) * 0.04 : 0)) * T)
      } else for (const [n, i] of list.entries()) i.setAlpha(on > 0 ? 0.35 + on * 0.65 : 0.16 + Math.sin(now * 2 + n) * 0.04).setDisplaySize((on > 0 ? 1 : 0.55) * T, 0.4 * T)
    }
    for (const [id, i] of this.decks) { const b = map.barriers[id]!; if (b.kind === 'mover') { const p = moverPos(b, mix(q.movers[id]!.at, s.movers[id]!.at)); i.setPosition(p.x * T, p.y * T) } }
    this.drawBig(map, s, mix, q, now)
    for (const [id, i] of this.springs) { const t = Math.max(0, (this.boing.get(id) ?? 0) - 1 / 60), on = s.signals[id]?.on ?? true, b = map.barriers[id]!; this.boing.set(id, t); i.setAlpha(on ? 1 : 0.4); if (b.kind === 'spring') i.setDisplaySize(b.w * T, (0.7 + (t ? Math.sin(t * 27) * t * 1.6 : on ? Math.sin(now * 4 + b.x) * 0.03 : -0.3)) * T) }
    for (const [id, i] of this.rings) { const b = map.barriers[id]!, w = s.movers[id]?.wait ?? 0; if (b.kind === 'ring') i.setAlpha(w && w <= CRUMBLE_GONE ? 0.15 : 1).setTint(b.loose ? 0xff9a6a : 0xffffff).setPosition((b.x + (w > CRUMBLE_GONE ? Math.sin(now * 55) * 0.05 : 0)) * T, (b.y - 0.1) * T).setRotation(Math.sin(now * 2 + b.x) * 0.12) }
    for (const [id, i] of this.plates) { const sq = map.sensors[id]!; i.setY((sq.y + (s.held[id]!.length ? 0.2 : 0.08) * (sq.up ? -1 : 1)) * T) }
    for (const [id, i] of this.sticks) i.setRotation(s.levers[id] ? 0.6 : -0.6)
    for (const [id, i] of this.mirrors) { const m = map.barriers[id]!; if (m.kind !== 'mirror') continue; const on = s.signals[id]?.on ?? false, flat = m.idle && !on, slash = m.idle ? m.at === '/' : (m.at === '/') !== on, to = flat ? 0 : slash ? Math.PI / 4 : -Math.PI / 4; i.setRotation(i.rotation + (to - i.rotation) * 0.25).setAlpha(flat ? 0.6 : 1) }
    for (const [id, i] of this.eyes) i.setDisplaySize(T * (s.held[id]!.length ? 1.2 : 1), T * (s.held[id]!.length ? 1.2 : 1))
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
        if (!b || from.kind === 'zone' || !WIRED.has(b.kind)) continue
        const p = b.kind === 'mover' ? moverPos(b, s.movers[t]!.at) : b.kind === 'magnet' ? magnetAt(b, s.movers[t]!.at) : b, tx = p.x + (b.kind === 'mirror' ? 1 : 'w' in b ? b.w : 0) / 2, ty = b.kind === 'door' ? b.y + 0.4 : p.y + 0.15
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
      const at = ids.map((id) => { const b = map.barriers[id]!; if (b.kind !== 'mover') return { x: 0, y: 0, w: 0 }; const p = moverPos(b, mix(q.movers[id]!.at, s.movers[id]!.at)); return { x: p.x + b.w / 2, y: p.y, w: b.w } })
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
    for (const [id, b] of Object.entries(map.barriers)) if (b.kind === 'mover' && b.swing) {
      const p = moverPos(b, mix(q.movers[id]!.at, s.movers[id]!.at)), px = b.swing.x * T, py = b.swing.y * T, tx = (p.x + b.w / 2) * T, ty = (p.y - 2) * T
      for (const [w, c] of [[8, 0x3a2a4a], [4, 0xe8c27a]] as const) { g.lineStyle(w, c, 1).lineBetween(px, py, tx, ty); for (const d of [0.15, b.w - 0.15]) g.lineBetween(tx, ty, (p.x + d) * T, p.y * T) }
      const len = Math.hypot(tx - px, ty - py); for (let d = 12; d < len; d += 16) g.fillStyle(0x3a2a4a, 0.55).fillCircle(px + (tx - px) * d / len, py + (ty - py) * d / len, 3)
      g.fillStyle(0x3a2a4a, 1).fillCircle(px, py, 0.4 * T).fillStyle(0xf2b13c, 1).fillCircle(px, py, 0.26 * T)
    }
    for (const b of Object.values(map.barriers)) if (b.kind === 'ring') g.lineStyle(6, 0x3a2a4a, 1).lineBetween(b.x * T, (b.y - 1.6) * T, b.x * T, (b.y - 0.4) * T).lineStyle(3, 0xe8c27a, 1).lineBetween(b.x * T, (b.y - 1.6) * T, b.x * T, (b.y - 0.4) * T).fillStyle(0x3a2a4a, 1).fillCircle(b.x * T, (b.y - 1.6) * T, 0.16 * T)
    for (const [id, b] of Object.entries(map.barriers)) if (b.kind === 'mover' && b.orbit) {
      const p = moverPos(b, mix(q.movers[id]!.at, s.movers[id]!.at)), x = b.orbit.x * T, y = b.orbit.y * T
      for (const [w, c] of [[9, 0x3a2a4a], [4, 0xffd9ea]] as const) g.lineStyle(w, c, 1).lineBetween(x, y, (p.x + b.w / 2) * T, p.y * T)
      g.fillStyle(0x3a2a4a, 1).fillCircle(x, y, 0.6 * T).fillStyle(0xffc93c, 1).fillCircle(x, y, 0.42 * T)
    }
    // Đèn nhịp: vòng vơi dần cho biết còn bao lâu để các bạn nhấn theo.
    for (const r of map.signals) if (r.mode === 'pulse') for (const { id } of sensorsOf(r.when, map)) {
      const p = map.sensors[id]!, left = s.signals[r.id]!.on ? s.signals[r.id]!.t / ((r.seconds ?? 1) * 60) : 0, x = p.x * T, y = (p.y - 2.1) * T
      g.lineStyle(7, 0x23315c, 0.75).strokeCircle(x, y, 0.32 * T)
      if (left) g.lineStyle(7, 0xffc93c, 1).beginPath().arc(x, y, 0.32 * T, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2).strokePath()
    }
    const f = this.smoke.clear()
    if (s.fog === null) return
    if (map.fog?.chase) { this.drawChase(map, q.fog === null ? s.fog : mix(q.fog, s.fog), now); return }
    const y = (q.fog === null ? s.fog : mix(q.fog, s.fog)) * T, W = map.tiles[0]!.length, H = map.tiles.length * T
    for (const [lift, color, alpha] of [[-10, 0xc79bff, 0.3], [6, 0x8b4fe0, 0.45], [26, 0x5a22b0, 0.5]] as const) {
      f.fillStyle(color, alpha).beginPath().moveTo(0, H)
      for (let x = 0; x <= W; x += 0.5) f.lineTo(x * T, Math.min(H, y + lift + Math.sin(x * 1.3 + now * 1.7 + lift) * 7 + Math.sin(x * 0.5 - now) * 5))
      f.lineTo(W * T, H).closePath().fillPath()
    }
  }

  /** Thứ đuổi theo sau lưng: đống tuyết lăn, hoặc bức tường gai có mặt mũi cau có. */
  private drawChase(map: LevelMap, at: number, now: number) {
    const { look, top, bottom } = map.fog!.chase!, f = this.smoke, dir = map.fog!.to > map.fog!.from ? 1 : -1, X = (d: number) => (at + d * dir) * T, H = bottom - top
    const slab = (d0: number, d1: number, c: number, a = 1) => { const x = Math.min(X(d0), X(d1)); f.fillStyle(c, a).fillRect(x, top * T, Math.abs(X(d1) - X(d0)), H * T) }
    const eyes = (d: number, y: number) => { for (const e of [-0.8, 0.8]) f.fillStyle(0xffffff, 1).fillCircle(X(d + e), y * T, 0.55 * T).fillStyle(0x23315c, 1).fillCircle(X(d + e + 0.2), (y + 0.05) * T, 0.26 * T).lineStyle(7, 0x23315c, 1).lineBetween(X(d + e - 0.6), (y - (e < 0 ? 0.95 : 0.45)) * T, X(d + e + 0.6), (y - (e < 0 ? 0.45 : 0.95)) * T) }
    if (look === 'monster') {
      // Con thạch khổng lồ: thân phập phồng, một hàm răng, vồ tới thì há miệng.
      const wob = (y: number) => Math.sin(y * 0.9 + now * 5) * 0.35, far = Math.min(46, Math.abs(at - map.fog!.from) + 6)
      for (const [grow, c] of [[0.25, 0x3a1a4a], [0, 0x8a3ac0], [-0.9, 0xa85ae0]] as const) { f.fillStyle(c, 1).beginPath().moveTo(X(-far), top * T); for (let i = 0; i <= 24; i++) { const v = i / 24, y = H * v; f.lineTo(X(-0.3 + grow + wob(y) - Math.pow(Math.abs(v - 0.5) * 2, 4) * 2.4), (top + y) * T) } f.lineTo(X(-far), bottom * T).closePath().fillPath() }
      const open = 0.8 + Math.abs(Math.sin(now * 6)) * 0.9, my = top + H * 0.62
      f.fillStyle(0x3a1a4a, 1).fillEllipse(X(-2), my * T, 3.4 * T, open * 2 * T)
      for (let i = -2; i <= 2; i++) f.fillStyle(0xffffff, 1).fillTriangle(X(-2 + i * 0.6 - 0.28), (my - open * 0.85) * T, X(-2 + i * 0.6 + 0.28), (my - open * 0.85) * T, X(-2 + i * 0.6), (my - open * 0.85 + 0.55) * T)
      for (let i = 0; i < 7; i++) f.fillStyle(0xc79bff, 0.7).fillCircle(X(-3 - ((i * 1.7) % 5)), (top + ((i * 3.1 + now) % H)) * T, (0.15 + (i % 3) * 0.1) * T)
      eyes(-2.2, top + H * 0.34 + Math.sin(now * 7) * 0.12)
      return
    }
    if (look === 'spikes') {
      slab(-7, -0.9, 0x6b5a7a); slab(-1.5, -0.9, 0x3a2a4a)
      for (let y = 0; y < H; y++) f.fillStyle(y % 2 ? 0xdfe6ee : 0xb8c4d2, 1).fillTriangle(X(-0.95), (top + y) * T, X(-0.95), (top + y + 1) * T, X(0.05), (top + y + 0.5) * T)
      for (let d = -6; d < -3; d += 2) for (let y = 1; y < H; y += 2) f.fillStyle(0x3a2a4a, 0.5).fillCircle(X(d), (top + y) * T, 0.16 * T)
      eyes(-3.6, top + H / 2 + Math.sin(now * 9) * 0.1)
      return
    }
    slab(-Math.min(40, Math.abs(at - map.fog!.from) + 1.2), -1.2, 0xe6f4fb)
    const n = Math.ceil(H / 1.5)
    for (let i = 0; i <= n; i++) {
      const y = (top + (H * i) / n) * T, r = 1.15 * T, x = X(-1.1), a = now * 5 * dir + i
      f.fillStyle(0xffffff, 1).fillCircle(x, y, r).lineStyle(5, 0xb5d9ea, 1).beginPath().arc(x, y, r * 0.6, a, a + 2).strokePath()
    }
    for (let i = 0; i < 14; i++) { const t = (now * 1.7 + i * 0.37) % 1; f.fillStyle(0xffffff, 1 - t).fillCircle(X(t * 1.6 - 0.4), (top + ((i * 2.7) % H)) * T, (0.3 - t * 0.2) * T) }
    eyes(-3.4, top + H / 2 + Math.sin(now * 12) * 0.12)
  }

  private drawBeams(map: LevelMap, s: GameState, g: Phaser.GameObjects.Graphics, now: number) {
    // Ánh sáng vàng hiền: vệt mảnh và êm, có hạt chạy theo chiều tia, khác hẳn tia nguy hiểm.
    for (const [id, b] of Object.entries(map.barriers)) if (b.kind === 'light') {
      const { points: p } = lightPath(map, s, id)
      for (const [w, a] of [[16, 0.2], [7, 0.6]] as const) { g.lineStyle(w, LIGHT, a); for (let i = 1; i < p.length; i++) g.lineBetween(p[i - 1]!.x * T, p[i - 1]!.y * T, p[i]!.x * T, p[i]!.y * T) }
      g.fillStyle(0xffffff, 0.95)
      for (let i = 1, far = 0; i < p.length; i++) { const u = p[i - 1]!, v = p[i]!, len = Math.hypot(v.x - u.x, v.y - u.y); for (let d = (((now * 6 - far) % 2.5) + 2.5) % 2.5; d < len; d += 2.5) g.fillCircle((u.x + (v.x - u.x) * d / len) * T, (u.y + (v.y - u.y) * d / len) * T, 3.5); far += len }
    }
    for (const [id, b] of Object.entries(map.barriers)) {
      if (b.kind !== 'beam' || b.look) continue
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
