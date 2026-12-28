import { describe, expect, it } from 'vitest'
import { trainingLevel } from '@trio/levels'
import { cloneState, createState, ROLES, step, validateMap, type LevelMap, type Role } from '../src/index.ts'
import { explore, I, mapOf, run } from './helpers.ts'

const room = (floor: string, h = 8) => [...Array(h).fill('#' + '.'.repeat(floor.length - 2) + '#'), floor, '#'.repeat(floor.length)]

describe('di chuyển', () => {
  const map = mapOf(room('#'.repeat(20)), { x: 3, y: 8 })
  it('chạy khoảng 6 ô mỗi giây và dừng khi thả nút', () => {
    const s = createState(map, ['fire']), p = s.players[0]!
    run(map, s, 'fire', 'R', 60)
    expect(p.x - 3).toBeGreaterThan(5.5); expect(p.x - 3).toBeLessThan(6.05)
    run(map, s, 'fire', '', 10)
    expect(p.vx).toBe(0)
  })
  it('nhảy cao 2,6 ô khi giữ, thấp hơn rõ khi bấm nhanh', () => {
    const peak = (hold: number) => {
      const s = createState(map, ['fire']); let top = 8
      for (let i = 0; i < 60; i++) { step(map, s, { fire: I(i < hold ? 'J' : '') }); top = Math.min(top, s.players[0]!.y) }
      expect(s.players[0]!.y).toBe(8)
      return 8 - top
    }
    expect(peak(60)).toBeCloseTo(2.6, 1); expect(peak(3)).toBeLessThan(1.6)
  })
  it('giữ nút nhảy không tự nhảy lại', () => {
    const s = createState(map, ['fire'])
    expect(run(map, s, 'fire', 'J', 180).filter((e) => e.type === 'jump')).toHaveLength(1)
  })
  it('bấm nhảy sớm ngay trước khi chạm đất vẫn được tính', () => {
    const s = createState(map, ['fire']), p = s.players[0]!
    run(map, s, 'fire', 'J', 20)
    while (!(p.vy > 0 && p.y > 7.3)) run(map, s, 'fire', '', 1)
    expect(p.grounded).toBe(false)
    expect(run(map, s, 'fire', 'J', 8).some((e) => e.type === 'jump')).toBe(true)
  })
  it('rời mép trong 0,1 giây vẫn nhảy được, muộn hơn thì không', () => {
    const cliff = mapOf(['#..........#', '#..........#', '#..........#', '#..........#', '#####......#', '#..........#', '#..........#', '############'], { x: 3, y: 4 })
    const tryJump = (delay: number) => {
      const s = createState(cliff, ['fire'])
      while (s.players[0]!.grounded) run(cliff, s, 'fire', 'R', 1)
      run(cliff, s, 'fire', 'R', delay)
      return run(cliff, s, 'fire', 'RJ', 2).some((e) => e.type === 'jump')
    }
    expect(tryJump(3)).toBe(true); expect(tryJump(10)).toBe(false)
  })
  it('đụng trần thấp thì dừng ngay dưới trần, không bị kéo giật xuống', () => {
    const low = mapOf(['##########', '#........#', '#........#', '#........#', '##########'], { x: 3, y: 4 })
    const s = createState(low, ['fire']), p = s.players[0]!
    let top = 4, prev = 4
    for (let i = 0; i < 60; i++) { step(low, s, { fire: I('J') }); expect(Math.abs(p.y - prev)).toBeLessThan(0.31); prev = p.y; top = Math.min(top, p.y) }
    expect(top).toBeCloseTo(2.4, 5)
  })
  it('không đi xuyên tường, trần hay sàn dù chạy lâu với mọi tổ hợp nút', () => {
    const s = createState(trainingLevel, ROLES)
    let seed = 7
    const keys = ['', 'L', 'R', 'J', 'LJ', 'RJ', 'D', 'RD']
    for (let i = 0; i < 40000; i++) {
      const before = s.players.map((p) => ({ x: p.x, y: p.y, phase: s.phase }))
      if (i % 9 === 0) seed = (seed * 48271) % 2147483647
      step(trainingLevel, s, { fire: I(keys[seed % 8]), water: I(keys[(seed >> 5) % 8]), acid: I(keys[(seed >> 9) % 8]) })
      s.players.forEach((p, i) => { const b = before[i]!; if (b.phase !== 'PLAYER_DIED' && Math.hypot(p.x - b.x, p.y - b.y) > 0.4) throw new Error(`${p.role} nhảy cóc từ ${b.x},${b.y} tới ${p.x},${p.y}`) })
      for (const p of s.players) for (const dx of [-0.34, 0.34]) for (const dy of [-0.01, -0.7, -1.39])
        if (trainingLevel.tiles[Math.floor(p.y + dy)]?.[Math.floor(p.x + dx)] === '#') throw new Error(`${p.role} lọt vào tường tại ${p.x},${p.y}`)
    }
  })
})

describe('thang', () => {
  const map = mapOf(['#......#', '#......#', '#......#', '####H###', '#...H..#', '#...H..#', '#...H..#', '########'], { x: 4.5, y: 7 })
  it('giữ nhảy để leo lên và đứng trên sàn; nút xuống để tụt xuống', () => {
    const s = createState(map, ['acid']), p = s.players[0]!
    run(map, s, 'acid', 'J', 90)
    expect(p).toMatchObject({ y: 3, grounded: true, climbing: false })
    run(map, s, 'acid', '', 60); expect(p.y).toBe(3)
    run(map, s, 'acid', 'D', 90); expect(p.y).toBe(7)
  })
  it('thả nút giữa chừng thì trượt xuống chậm', () => {
    const s = createState(map, ['acid']), p = s.players[0]!
    run(map, s, 'acid', 'J', 30); const y = p.y
    run(map, s, 'acid', '', 30)
    expect(p.y - y).toBeGreaterThan(0.5); expect(p.y - y).toBeLessThan(1)
  })
  it('chạy ngang qua miệng thang không bị rơi', () => {
    const m = { ...map, spawns: [{ x: 1.5, y: 3 }] }, s = createState(m, ['acid'])
    run(m, s, 'acid', 'R', 60)
    expect(s.players[0]!.y).toBe(3); expect(s.players[0]!.x).toBeGreaterThan(6)
  })
})

describe('luật nguyên tố', () => {
  const tile: Record<Role, string> = { fire: 'F', water: 'W', acid: 'A' }
  for (const role of ROLES) for (const pool of ROLES)
    it(`${role} ${role === pool ? 'đi qua' : 'chết khi chạm'} hồ ${pool}`, () => {
      const map = mapOf(room('####' + tile[pool].repeat(7) + '#####'), { x: 2, y: 8 })
      const s = createState(map, [role])
      const events = run(map, s, role, 'R', 125)
      if (role === pool) { expect(events.some((e) => e.type === 'death')).toBe(false); expect(s.players[0]!.x).toBeGreaterThan(12) }
      else expect(events.find((e) => e.type === 'death')).toMatchObject({ role, cause: pool })
    })
  for (const role of ROLES)
    it(`${role} không nhảy qua được hồ 7 ô của người khác, nhưng qua được hồ 3 ô`, () => {
      const far = (n: number) => explore(mapOf(room('####' + 'FWA'[(ROLES.indexOf(role) + 1) % 3]!.repeat(n) + '######')), role, { x: 2, y: 8 }).reaches({ x: 5.5 + n, y: 8 })
      expect(far(7)).toBe(false); expect(far(3)).toBe(true)
    }, 60_000)
})

describe('vật phẩm và chiến thắng', () => {
  it('chỉ đúng nhân vật nhặt được vật phẩm của mình', () => {
    const map: LevelMap = { ...mapOf(room('#'.repeat(20)), { x: 2, y: 8 }), gems: [{ role: 'water', x: 5, y: 7.4 }] }
    const s = createState(map, ['fire', 'water'])
    run(map, s, 'fire', 'R', 60); expect(s.gems).toEqual([false])
    run(map, s, 'water', 'R', 60); expect(s.gems).toEqual([true])
  })
  it('chỉ thắng khi mọi người cùng đứng ở cửa của mình', () => {
    const map: LevelMap = { ...mapOf(room('#'.repeat(20)), { x: 2, y: 8 }), exits: [{ role: 'fire', x: 2, y: 8 }, { role: 'water', x: 5, y: 8 }] }
    const s = createState(map, ['fire', 'water'])
    run(map, s, 'fire', '', 30); expect(s.phase).not.toBe('LEVEL_COMPLETE')
    for (let i = 0; i < 60 && s.phase !== 'LEVEL_COMPLETE'; i++) run(map, s, 'water', 'R', 1)
    expect(s.phase).toBe('LEVEL_COMPLETE')
  })
})

describe('sẵn sàng cho multiplayer', () => {
  it('cùng input cho cùng kết quả, kể cả khi tua lại từ bản sao', () => {
    const keys = (i: number) => ({ fire: I(['R', 'RJ', 'L', 'J'][(i >> 4) % 4]), water: I(['J', 'R', 'RJ'][(i >> 3) % 3]) })
    const a = createState(trainingLevel, ['fire', 'water']); let mid = a
    for (let i = 0; i < 900; i++) { if (i === 400) mid = JSON.parse(JSON.stringify(cloneState(a))); step(trainingLevel, a, keys(i)) }
    for (let i = 400; i < 900; i++) step(trainingLevel, mid, keys(i))
    expect(mid).toEqual(a)
  })
  it('từ chối trùng nhân vật', () => expect(() => createState(trainingLevel, ['fire', 'fire'])).toThrow())
})

describe('level', () => {
  it('sân tập hợp lệ', () => expect(validateMap(trainingLevel)).toEqual([]))
})
