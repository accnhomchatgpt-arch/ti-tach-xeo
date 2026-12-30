import { BODY_H } from '@trio/game-core'
import { MiniMap, lookAt, ZOOMS } from './minimap.ts'
import { T, type GameScene } from './scene.ts'

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * Bản đồ nhỏ ở góc khung chơi và bản đồ lớn. Cả hai chỉ là lớp nhìn: game vẫn chạy, nút điều khiển vẫn dùng được.
 * Bản đồ nhỏ tự mờ đi khi có nhân vật ở phía sau nó.
 */
export class MapView {
  open = false
  private art = new MiniMap()
  private small = $('mini'); private smallCv = this.small.querySelector('canvas')!
  private big = $('bigmap'); private bigCv = this.big.querySelector('canvas')!
  private zoom = 1; private at: { x: number; y: number } | null = null
  private due = 0
  private fingers = new Map<number, { x: number; y: number }>()

  constructor(private scene: GameScene, private o: { mini(): boolean; setMini(on: boolean): void; changed(): void }) {
    this.small.onclick = () => this.show(true)
    $('map-close').onclick = () => this.show(false)
    $('map-in').onclick = () => this.step(1); $('map-out').onclick = () => this.step(-1)
    $('map-mini').onclick = () => { o.setMini(!o.mini()); this.label() }
    for (const b of [this.small, ...this.big.querySelectorAll('button')]) b.addEventListener('click', () => (b as HTMLElement).blur())
    // Bàn phím vẫn là của nhân vật: nút trên bản đồ không giữ phím cách.
    this.bigCv.addEventListener('wheel', (e) => { e.preventDefault(); this.scale(e.deltaY < 0 ? 1.2 : 1 / 1.2) }, { passive: false })
    this.bigCv.onpointerdown = (e) => { this.bigCv.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
    this.bigCv.onpointermove = (e) => {
      const was = this.fingers.get(e.pointerId); if (!was) return
      const other = [...this.fingers].find(([k]) => k !== e.pointerId)?.[1], now = { x: e.clientX, y: e.clientY }, look = this.look()
      if (other) this.scale(Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y)))
      else if (this.zoom > 1) this.at = { x: look.x - (now.x - was.x) / look.px, y: look.y - (now.y - was.y) / look.px }
      this.fingers.set(e.pointerId, now)
    }
    this.bigCv.onpointerup = this.bigCv.onpointercancel = (e) => { this.fingers.delete(e.pointerId) }
  }
  /** Màn vừa trọn khung hình thì không cần bản đồ. */
  get useful() { return this.scene.large }
  show(on: boolean) {
    this.open = on && this.useful; if (this.open) { this.zoom = 1; this.at = null; this.due = 0 }
    this.label(); this.o.changed(); this.arrange()
  }
  reset() { this.show(false) }
  step(dir: 1 | -1) { const i = ZOOMS.findIndex((z) => z >= this.zoom - 0.01), next = ZOOMS[clamp((i < 0 ? ZOOMS.length - 1 : i) + dir, 0, ZOOMS.length - 1)]!; this.scale(next / this.zoom) }
  private scale(by: number) { this.zoom = clamp(this.zoom * by, 1, ZOOMS.at(-1)!); if (this.zoom === 1) this.at = null; this.due = 0; this.label() }
  private label() {
    $('map-mini').textContent = this.o.mini() ? 'Ẩn bản đồ nhỏ' : 'Hiện bản đồ nhỏ'
    $<HTMLButtonElement>('map-out').disabled = this.zoom <= 1; $<HTMLButtonElement>('map-in').disabled = this.zoom >= ZOOMS.at(-1)!
  }
  /** Gọi khi khung chơi đổi cỡ, hoặc khi bật tắt. */
  arrange() {
    this.big.hidden = !this.open; this.small.hidden = this.open || !this.useful || !this.o.mini()
    const w = $('stage').clientWidth, sw = Math.round(clamp(w * 0.23, 116, 240)), fit = (cv: HTMLCanvasElement, a: number, b: number) => { const r = devicePixelRatio || 1; cv.width = Math.round(a * r); cv.height = Math.round(b * r) }
    this.small.style.width = `${sw}px`; this.small.style.height = `${Math.round((sw * 9) / 16)}px`; fit(this.smallCv, sw, Math.round((sw * 9) / 16))
    if (this.open) fit(this.bigCv, this.bigCv.clientWidth, this.bigCv.clientHeight)
    this.due = 0; this.label()
  }
  private get me() { const s = this.scene, i = Math.max(0, s.state.players.findIndex((p) => p.role === s.focus)); return s.spots()[i]! }
  private look() { const m = this.scene.map, cv = this.bigCv, p = this.at ?? { x: this.me.x, y: this.me.y - 0.7 }; return lookAt(m.tiles[0]!.length, m.tiles.length, cv.clientWidth, cv.clientHeight, this.zoom, p.x, p.y) }

  /** Mỗi khung hình của game; bản đồ chỉ cần vẽ lại chừng 15 lần mỗi giây. */
  frame(now: number) {
    if (!this.useful || (now < this.due && now > this.due - 1)) return
    this.due = now + 1 / 15
    const { map, state, focus } = this.scene, spots = this.scene.spots()
    if (this.open) { this.art.paint(this.bigCv, map, state, this.look(), focus, spots, now, true); return }
    if (this.small.hidden) return
    const w = this.smallCv.clientWidth, h = this.smallCv.clientHeight, W = map.tiles[0]!.length, H = map.tiles.length, me = this.me
    // Bản đồ nhỏ cho thấy một vùng rộng gấp rưỡi khung chơi, luôn có mình ở giữa.
    this.art.paint(this.smallCv, map, state, lookAt(W, H, w, h, Math.max(1, Math.max(W / 48, H / 27)), me.x, me.y - 0.7), focus, spots, now, false)
    const v = this.scene.cameras.main.worldView, st = $('stage'), kx = st.clientWidth / v.width, ky = st.clientHeight / v.height, left = st.clientWidth - w - 14, top = st.clientHeight - h - 14
    const under = spots.some((p) => (p.x * T - v.x) * kx > left - 14 && (p.y * T - v.y) * ky > top - 6 && (p.x * T - v.x) * kx < st.clientWidth && ((p.y - BODY_H) * T - v.y) * ky < st.clientHeight)
    this.small.classList.toggle('under', under)
  }
}
