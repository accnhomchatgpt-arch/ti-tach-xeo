import { ROLES, type Input, type Role } from '@trio/game-core'
import type { Action, KeyMap } from './settings.ts'

/**
 * Gộp bàn phím và cảm ứng. Mỗi ngón tay được theo dõi riêng theo pointerId, nên giữ hướng bằng một ngón
 * và nhảy liên tục bằng ngón khác không ảnh hưởng nhau.
 */
export class Controls {
  /** Nhân vật do nút cảm ứng điều khiển. */
  active: Role = 'fire'
  private keys = new Set<string>()
  private fingers = new Map<number, Action>()
  /** Lần bấm chưa được đọc: giữ lại để chạm rất nhanh giữa hai khung hình không bị mất. */
  private taps = new Set<string>()

  constructor(private map: KeyMap, private el: { dirZone: HTMLElement; jumpZone: HTMLElement; left: HTMLElement; right: HTMLElement; jump: HTMLElement; down: HTMLElement }) {
    const used = (code: string) => ROLES.some((r) => Object.values(this.map[r]).includes(code))
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !used(e.code) || (e.target as Element).closest?.('input, .sheet')) return
      e.preventDefault()
      if (!e.repeat) { this.keys.add(e.code); this.taps.add(e.code) }
    })
    addEventListener('keyup', (e) => this.keys.delete(e.code))

    const press = (zone: HTMLElement, pick: (e: PointerEvent) => Action) => zone.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      const a = pick(e); this.fingers.set(e.pointerId, a); this.taps.add('touch:' + a); this.paint()
    })
    press(el.dirZone, (e) => this.side(e.clientX))
    press(el.jumpZone, () => 'jump')
    press(el.down, () => 'down')
    // Theo dõi trên cả trang: ngón tay trượt khỏi nút vẫn giữ lệnh, trượt qua nút bên kia thì đổi hướng.
    addEventListener('pointermove', (e) => {
      const a = this.fingers.get(e.pointerId)
      if (a !== 'left' && a !== 'right') return
      const next = this.side(e.clientX, a)
      if (next !== a) { this.fingers.set(e.pointerId, next); this.paint() }
    })
    for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => { if (this.fingers.delete(e.pointerId)) this.paint() })
    addEventListener('blur', () => this.clear())
  }

  private side(x: number, current?: Action): Action {
    const l = this.el.left.getBoundingClientRect(), r = this.el.right.getBoundingClientRect(), mid = (l.right + r.left) / 2
    // Vùng đệm nhỏ ở giữa để hướng không nhấp nháy khi ngón tay nằm ngay ranh giới.
    if (current && Math.abs(x - mid) < 8) return current
    return x < mid ? 'left' : 'right'
  }

  private paint() {
    const on = this.touchInput(false)
    for (const a of ['left', 'right', 'jump', 'down'] as const) this.el[a].classList.toggle('on', on[a])
  }

  private touchInput(withTaps: boolean): Input {
    const held = [...this.fingers.values()], dir = held.findLast((a) => a === 'left' || a === 'right')
    const tap = (a: Action) => withTaps && this.taps.delete('touch:' + a)
    const jump = tap('jump'), down = tap('down'), l = tap('left'), r = tap('right')
    return { left: dir ? dir === 'left' : l && !r, right: dir ? dir === 'right' : r, jump: held.includes('jump') || jump, down: held.includes('down') || down }
  }

  read(role: Role): Input {
    const k = this.map[role], on = (a: Action) => { const tapped = this.taps.delete(k[a]); return this.keys.has(k[a]) || tapped }
    const out: Input = { left: on('left'), right: on('right'), jump: on('jump'), down: on('down') }
    if (role !== this.active) return out
    const t = this.touchInput(true)
    return { left: out.left || t.left, right: out.right || t.right, jump: out.jump || t.jump, down: out.down || t.down }
  }

  /** Nhả mọi nút: khi tạm dừng, đổi nhân vật, mất focus hay chuyển ứng dụng. */
  clear() { this.keys.clear(); this.fingers.clear(); this.taps.clear(); this.paint() }
}
