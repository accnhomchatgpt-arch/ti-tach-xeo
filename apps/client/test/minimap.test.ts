import { compileLevel, createState, step, SEEN_H, SEEN_W } from '@trio/game-core'
import { levels } from '@trio/levels'
import { expect, it } from 'vitest'
import { lookAt, seenAt, ZOOMS } from '../src/minimap.ts'

it('mức 1 thấy trọn bản đồ; phóng to thì đặt mình vào giữa nhưng không lộ khoảng trống ngoài mép', () => {
  for (const [W, H] of [[96, 18], [128, 36], [64, 72]] as const) for (const [w, h] of [[640, 300], [1100, 620]] as const) for (const zoom of ZOOMS) for (const [x, y] of [[0, 0], [W, H], [W / 2, H / 2], [9, H - 3]] as const) {
    const l = lookAt(W, H, w, h, zoom, x, y), hw = w / l.px / 2, hh = h / l.px / 2
    if (zoom === 1) expect(hw >= W / 2 - 1e-9 && hh >= H / 2 - 1e-9).toBe(true)
    if (hw * 2 < W) { expect(l.x - hw).toBeGreaterThanOrEqual(-1e-9); expect(l.x + hw).toBeLessThanOrEqual(W + 1e-9) } else expect(l.x).toBe(W / 2)
    if (hh * 2 < H) { expect(l.y - hh).toBeGreaterThanOrEqual(-1e-9); expect(l.y + hh).toBeLessThanOrEqual(H + 1e-9) } else expect(l.y).toBe(H / 2)
  }
})
it('vùng đã khám phá: chỗ xuất phát sáng ngay, chỗ xa thì chưa, đi tới đâu sáng tới đó', () => {
  const map = compileLevel(levels.bounce, ['fire', 'water']), s = createState(map, ['fire', 'water']), go = { left: false, right: true, jump: false, down: false }
  for (let i = 0; i < 60; i++) step(map, s, { fire: { ...go, right: i < 30 } }); const p = s.players[0]!, end = map.exits[0]!; expect(seenAt(s, p.x, p.y - 1)).toBe(true); expect(seenAt(s, end.x, end.y - 1)).toBe(false)
  const before = s.seen.join(); for (let i = 0; i < 400; i++) step(map, s, { fire: go }); expect(s.seen.join()).not.toBe(before); expect(seenAt(s, s.players[0]!.x, s.players[0]!.y - 1)).toBe(true)
})
it('mọi màn đều đủ chỗ để nhớ vùng đã đi qua', () => { for (const l of Object.values(levels)) expect(compileLevel(l, ['fire', 'water']).tiles[0]!.length / SEEN_W).toBeLessThanOrEqual(31); expect(SEEN_H).toBeGreaterThan(0) })
