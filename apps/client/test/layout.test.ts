import { describe, expect, it } from 'vitest'
import { computeLayout, type Rect } from '../src/layout.ts'

const none = { top: 0, right: 0, bottom: 0, left: 0 }, notch = { top: 0, right: 47, bottom: 21, left: 47 }
const DEVICES = {
  'iPhone SE 16:9': [667, 375, none], 'iPhone 14 19.5:9': [844, 390, notch], 'iPhone 15 Pro Max': [932, 430, { top: 0, right: 59, bottom: 21, left: 59 }],
  'Safari còn thanh địa chỉ': [750, 331, notch], 'Android 20:9': [800, 360, none], 'Android 20:9 lớn': [915, 412, none], 'Chrome Android còn thanh địa chỉ': [800, 304, none],
  'Android 16:9 nhỏ': [640, 360, none], 'Android tai thỏ một bên': [873, 393, { top: 0, right: 0, bottom: 0, left: 36 }], 'iPad 4:3': [1024, 768, none],
} as const
const hit = (a: Rect, b: Rect) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01
const inside = (a: Rect, w: number, h: number) => a.x >= 0 && a.y >= 0 && a.x + a.w <= w + 0.01 && a.y + a.h <= h + 0.01

describe('bố cục điện thoại', () => {
  for (const [name, [w, h, insets]] of Object.entries(DEVICES)) for (const [label, size] of [['nhỏ', 0.85], ['vừa', 1], ['lớn', 1.2]] as const)
    it(`${name} ${w}×${h}, nút ${label}`, () => {
      for (const swap of [false, true]) for (const lift of [0, 1, 2]) for (const brace of [false, true]) for (const map of [false, true]) {
        const l = computeLayout({ w, h, insets, touch: true, aspect: 32 / 18, size, lift, swap, brace, map, bars: { top: 0, bottom: 0 } }), c = l.controls!
        const pads = [c.left, c.right, c.jump, c.down], hud = [c.bar, c.chips]
        // Khung chơi trọn trong vùng an toàn, đúng tỷ lệ, không bị thứ gì che
        expect(inside(l.stage, w, h)).toBe(true); expect(l.stage.w / l.stage.h).toBeCloseTo(32 / 18)
        expect(l.stage.x).toBeGreaterThanOrEqual(insets.left); expect(l.stage.x + l.stage.w).toBeLessThanOrEqual(w - insets.right); expect(l.stage.y).toBeGreaterThanOrEqual(insets.top)
        for (const p of hud) {
          expect(inside(p, w, h)).toBe(true); expect(hit(p, l.stage)).toBe(false)
          for (const q of [c.left, c.right, c.jump, ...(c.place === 'sides' || brace ? [c.down] : [])]) expect(hit(p, q)).toBe(false)
          expect(hit(p, c.dirZone) || hit(p, c.jumpZone)).toBe(false)
        }
        // Nút Bản đồ: không che khung chơi, không đè lên nút nào; ở dải dưới thì thay chỗ đồng hồ.
        if (map) {
          expect(inside(c.map, w, h)).toBe(true); expect(hit(c.map, l.stage)).toBe(false); expect(c.map.h).toBeGreaterThanOrEqual(44); expect(c.map.w).toBeGreaterThanOrEqual(44)
          for (const q of [c.left, c.right, c.jump, c.chips, ...(c.place === 'sides' ? [c.down, c.bar, c.dirZone] : [])]) expect(hit(c.map, q)).toBe(false)
        }
        expect(hit(c.bar, c.chips)).toBe(false); expect(hit(c.down, c.chips)).toBe(false)
        for (const p of pads) {
          expect(inside(p, w, h)).toBe(true); expect(hit(p, l.stage)).toBe(false)
          expect(Math.min(p.w, p.h)).toBeGreaterThanOrEqual(48)
        }
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(hit(pads[i]!, pads[j]!)).toBe(false)
        expect(c.right.x - c.left.x - c.left.w).toBeGreaterThanOrEqual(11.99)
        expect(hit(c.dirZone, c.jumpZone)).toBe(false); expect(hit(c.dirZone, l.stage) || hit(c.jumpZone, l.stage)).toBe(false)
        for (const p of [c.left, c.right]) expect(hit(p, c.dirZone)).toBe(true)
        expect(l.stage.w / 32, 'điểm ảnh mỗi ô').toBeGreaterThan(size > 1 ? 12.5 : 14.5)
      }
    })
  it('máy tính không có nút cảm ứng', () => expect(computeLayout({ w: 1280, h: 860, insets: none, touch: false, aspect: 32 / 18, size: 1, lift: 0, swap: false, bars: { top: 60, bottom: 80 } }).controls).toBeNull())
})
