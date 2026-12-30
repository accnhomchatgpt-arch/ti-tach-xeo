import { boatPlank, handPlank, live, magnetAt, moverPos, plankOf, plankY, SEEN_H, SEEN_W, tilesNow, toysOf, type GameState, type LevelMap, type Role } from '@trio/game-core'

const INK: Record<Role, string> = { fire: '#ff5a24', water: '#2f9bf0', acid: '#7bd021' }
const POOL: Record<string, string> = { F: '#ff7a1c', W: '#3fb4ff', A: '#9be022' }
/** Các mức phóng của bản đồ lớn; 1 là thấy trọn bản đồ. */
export const ZOOMS = [1, 1.6, 2.5, 4]

export interface Look { /** Ô ở giữa khung, và số điểm ảnh mỗi ô. */ x: number; y: number; px: number }
/** Khung nhìn trên bản đồ: phóng `px` quanh (x, y) nhưng không để lộ khoảng trống ngoài mép. Hàm thuần. */
export function lookAt(W: number, H: number, w: number, h: number, zoom: number, x: number, y: number): Look {
  const px = Math.min(w / W, h / H) * zoom, fit = (v: number, half: number, size: number) => (size <= half * 2 ? size / 2 : Math.min(size - half, Math.max(half, v)))
  return { px, x: fit(x, w / px / 2, W), y: fit(y, h / px / 2, H) }
}
export const seenAt = (s: GameState, x: number, y: number) => !!((s.seen[Math.floor(y / SEEN_H)] ?? 0) & (1 << Math.floor(x / SEEN_W)))

/**
 * Bản đồ vẽ thẳng từ GameState nên mọi máy trong phòng luôn thấy giống nhau: vùng đã đi qua do lõi game ghi lại (`seen`),
 * vị trí đồng đội là vị trí đang vẽ trên màn hình. Chỗ chưa tới chỉ hiện mờ hình khối, không lộ cửa ra, vật phẩm hay lối bí mật.
 */
export class MiniMap {
  private land = document.createElement('canvas')
  private key = ''
  private map: LevelMap | null = null

  /** Đất chỉ vẽ lại khi có thêm vùng mới, hoặc khi phòng dịch chuyển. */
  private ground(map: LevelMap, s: GameState) {
    const cabins = toysOf(map, 'cabin').map(([id]) => `${s.movers[id]!.wait}:${s.movers[id]!.at > 0 && s.movers[id]!.at < 0.6}`).join()
    const key = s.seen.join() + cabins
    if (this.map === map && this.key === key) return
    this.map = map; this.key = key
    const Q = 8, tiles = tilesNow(map, s), W = tiles[0]!.length, H = tiles.length, veils = toysOf(map, 'veil')
    this.land.width = W * Q; this.land.height = H * Q
    const c = this.land.getContext('2d')!
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = veils.some(([, v]) => x >= v.x && x < v.x + v.w && y >= v.y && y < v.y + v.h) ? '#' : tiles[y]![x]!, seen = seenAt(s, x, y)
      c.fillStyle = t === '#' ? (seen ? '#7a5230' : '#2c3a66') : seen ? POOL[t] ?? '#e6f6fa' : '#3a4a7c'
      c.fillRect(x * Q, y * Q, Q, Q)
      if (t === 'H') { c.fillStyle = seen ? '#d08a2c' : '#4a5a8c'; c.fillRect(x * Q + 1, y * Q, 1, Q); c.fillRect(x * Q + 6, y * Q, 1, Q); c.fillRect(x * Q + 1, y * Q + 2, 6, 1); c.fillRect(x * Q + 1, y * Q + 6, 6, 1) }
      if (t === '#' && seen && y && tiles[y - 1]![x] !== '#') { c.fillStyle = '#5fbf45'; c.fillRect(x * Q, y * Q, Q, 2) }
    }
  }

  /** `spots`: vị trí chân từng người đúng như đang vẽ. */
  paint(cv: HTMLCanvasElement, map: LevelMap, s: GameState, look: Look, me: Role, spots: { role: Role; x: number; y: number }[], now: number, big: boolean) {
    this.ground(map, s)
    const c = cv.getContext('2d')!, W = map.tiles[0]!.length, H = map.tiles.length, r = devicePixelRatio || 1, k = look.px * r
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1c2548'; c.fillRect(0, 0, cv.width, cv.height)
    c.setTransform(k, 0, 0, k, cv.width / 2 - look.x * k, cv.height / 2 - look.y * k)
    c.imageSmoothingEnabled = k < 8; c.drawImage(this.land, 0, 0, W, H)
    /** Cỡ chấm giữ nguyên trên màn hình dù phóng bao nhiêu. */
    const dot = r / k, box = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; const u = Math.max(w, 1.5 * dot), v = Math.max(h, 1.5 * dot); c.fillRect(x, y, u, v) }
    for (const [id, b] of Object.entries(map.barriers)) {
      if (!('x' in b) || !seenAt(s, b.x, Math.min(b.y, H - 1))) continue
      if (b.kind === 'door') { if (s.barriers[id]! < 0.5) box(b.x, b.y, b.w, b.h, b.crack ? '#b98d7a' : '#9a5be8') }
      else if (b.kind === 'bridge') { if (s.barriers[id]! >= 0.5) box(b.x, b.y, b.w, 0.6, b.fake ? '#7a5230' : '#b5793a') }
      else if (b.kind === 'mover') { const p = moverPos(b, s.movers[id]!.at); box(p.x, p.y, b.w, 0.6, '#ffc93c') }
      else if (b.kind === 'spring' || b.kind === 'tramp') box(b.x, b.y - 0.3, b.w, 0.5, '#ff7ac0')
      else if (b.kind === 'belt') box(b.x, b.y, b.w, 0.5, '#59627c')
      else if (b.kind === 'gravity') { if (live(s, id)) box(b.x, b.y, b.w, b.h, '#9a5be855') }
      else if (b.kind === 'wind') { if (live(s, id)) box(b.x, b.y, b.w, b.h, '#7fd0ff50') }
      else if (b.kind === 'magnet') { const p = magnetAt(b, s.movers[id]!.at); box(p.x - 0.7, p.y - 0.6, 1.4, 1.2, '#e0342c') }
      else if (b.kind === 'hook' || b.kind === 'ring') box(b.x - 0.4, b.y - 0.4, 0.8, 0.8, '#ffc93c')
      else if (b.kind === 'warp') box(b.x - 0.5, b.y - 1.8, 1, 1.8, '#14b3a4')
      else if (b.kind === 'tank') { const a = s.movers[id]!.at; if (a > 0) box(b.x, b.y + b.h * (1 - a), b.w, b.h * a, '#36c5d860') }
      else if (b.kind === 'seesaw' || b.kind === 'boat' || b.kind === 'hand') {
        const p = b.kind === 'seesaw' ? plankOf(b, s.movers[id]!.at) : b.kind === 'boat' ? boatPlank(b, s, id) : handPlank(b, s.movers[id]!.at)
        if (p) { c.strokeStyle = '#f2b13c'; c.lineWidth = Math.max(0.5, 1.5 * dot); c.beginPath(); c.moveTo(p.x, plankY(p, p.x)); c.lineTo(p.x + p.w, plankY(p, p.x + p.w)); c.stroke() }
      }
    }
    for (const q of s.crates) if (!q.lost && seenAt(s, q.x, q.y - 0.5)) box(q.x - 0.5, q.y - 1, 1, 1, '#d99b4e')
    s.balls.forEach((q, i) => { if (q.lost || !seenAt(s, q.x, q.y - 1)) return; const b = map.balls![i]!; c.fillStyle = b.deadly ? '#c8203c' : '#e8a04a'; c.beginPath(); c.arc(q.x, q.y - b.r, b.r, 0, 7); c.fill() })
    if (s.fog !== null && map.fog) { c.fillStyle = '#7a2cc088'; const f = map.fog; if (f.chase) { const d = f.to > f.from; c.fillRect(d ? 0 : s.fog, f.chase.top, d ? s.fog : W - s.fog, f.chase.bottom - f.chase.top) } else c.fillRect(0, s.fog, W, H - s.fog) }
    const pin = (x: number, y: number, size: number, col: string, line = '#fffdf5') => { c.fillStyle = col; c.strokeStyle = line; c.lineWidth = 1.4 * dot; c.beginPath(); c.arc(x, y, size * dot, 0, 7); c.fill(); c.stroke() }
    if (big || look.px > 3) map.gems.forEach((q, i) => { if (!s.gems[i] && seenAt(s, q.x, q.y)) { c.save(); c.translate(q.x, q.y); c.rotate(Math.PI / 4); const u = 2.6 * dot; c.fillStyle = q.role === 'team' ? '#b35de0' : INK[q.role]; c.strokeStyle = '#fffdf5'; c.lineWidth = dot; c.fillRect(-u, -u, u * 2, u * 2); c.strokeRect(-u, -u, u * 2, u * 2); c.restore() } })
    // Cờ luôn hiện để cả đội biết hướng đi; cửa ra chỉ hiện khi đã tới gần.
    map.flags?.forEach((q, i) => { const u = (big ? 9 : 7) * dot; c.strokeStyle = '#1c2548'; c.lineWidth = 2 * dot; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x, q.y - u * 1.5); c.stroke(); c.fillStyle = s.flag >= i ? '#ffc93c' : '#fffdf5'; c.beginPath(); c.moveTo(q.x, q.y - u * 1.5); c.lineTo(q.x + u, q.y - u * 1.1); c.lineTo(q.x, q.y - u * 0.7); c.closePath(); c.fill(); c.stroke() })
    for (const e of map.exits) if (seenAt(s, e.x, e.y - 1)) { const u = (big ? 6 : 4.5) * dot; c.fillStyle = INK[e.role]; c.strokeStyle = '#fffdf5'; c.lineWidth = 1.4 * dot; c.beginPath(); c.moveTo(e.x - u * 0.7, e.y); c.lineTo(e.x - u * 0.7, e.y - u); c.arc(e.x, e.y - u, u * 0.7, Math.PI, 0); c.lineTo(e.x + u * 0.7, e.y); c.closePath(); c.fill(); c.stroke() }
    const list = [...spots].sort((a, b) => Number(a.role === me) - Number(b.role === me))
    for (const p of list) { const y = p.y - 0.7, mine = p.role === me; if (mine) pin(p.x, y, (big ? 9 : 6.5) + Math.sin(now * 5) * 1.2, '#ffffff40', '#ffffff'); pin(p.x, y, mine ? (big ? 6 : 4.5) : big ? 5 : 3.8, INK[p.role]) }
  }
}
