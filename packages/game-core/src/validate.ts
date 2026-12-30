import type { CoopConfig, LevelFile } from './level-file.ts'
import { compileLevel } from './level-file.ts'
import { ROLES, type Expr, type LevelMap } from './types.ts'

/** Trả về danh sách lỗi dữ liệu; rỗng nghĩa là hợp lệ. */
export function validateMap(map: LevelMap): string[] {
  const errors: string[] = []
  const width = map.tiles[0]?.length ?? 0
  if (!width) return ['Bản đồ trống']
  map.tiles.forEach((row, y) => {
    if (row.length !== width) errors.push(`Hàng ${y} dài ${row.length}, cần ${width}`)
    const bad = row.match(/[^#.HFWA]/)
    if (bad) errors.push(`Hàng ${y} có ký tự lạ "${bad[0]}"`)
  })
  if (map.spawns.length < 3) errors.push('Cần đủ 3 vị trí xuất phát')
  for (const role of ROLES)
    if (map.exits.filter((e) => e.role === role).length !== 1) errors.push(`Cần đúng 1 cửa thoát cho ${role}`)
  const standing = { spawns: map.spawns, exits: map.exits, sensors: Object.values(map.sensors).filter((s) => s.kind !== 'eye' && s.kind !== 'zone' && !s.up), crates: map.crates }
  for (const [kind, list] of Object.entries(standing))
    list.forEach((p, i) => {
      if (map.tiles[p.y]?.[Math.floor(p.x)] !== '#') errors.push(`${kind}[${i}] không đứng trên nền đất`)
      if (map.tiles[p.y - 1]?.[Math.floor(p.x)] === '#') errors.push(`${kind}[${i}] nằm trong tường`)
    })

  const known = (kind: string) => (id: string) => map.sensors[id]?.kind === kind
  const seen = new Set<string>()
  const walk = (e: Expr, where: string): void => {
    if ('all' in e) return e.all.forEach((x) => walk(x, where))
    if ('any' in e) return e.any.forEach((x) => walk(x, where))
    if ('held' in e && (!(known('plate')(e.held) || known('eye')(e.held) || known('zone')(e.held)) || (e.by && !ROLES.includes(e.by as never) && !(e.by === 'crate' && map.sensors[e.held]?.crates)))) errors.push(`${where}: không có nút "${e.held}" hoặc nhân vật "${e.by}"`)
    if ('not' in e) return walk(e.not, where)
    if ('aboard' in e && map.barriers[e.aboard]?.kind !== 'mover') errors.push(`${where}: không có nền di chuyển "${e.aboard}"`)
    if ('clock' in e && !(e.on > 0 && e.on < e.clock)) errors.push(`${where}: nhịp cần 0 < on < clock`)
    if ('lever' in e && !known('lever')(e.lever)) errors.push(`${where}: không có cần "${e.lever}"`)
    if ('flag' in e && !map.flags?.[e.flag]) errors.push(`${where}: không có cờ ${e.flag}`)
    if ('balanced' in e && !Object.values(map.barriers).some((b) => b.kind === 'mover' && b.scale === e.balanced)) errors.push(`${where}: không có cân "${e.balanced}"`)
    if ('signal' in e && !seen.has(e.signal)) errors.push(`${where}: tín hiệu "${e.signal}" phải khai báo trước`)
    if ('collected' in e && e.collected !== 'all' && !ROLES.includes(e.collected as never)) errors.push(`${where}: vật phẩm của "${e.collected}"?`)
  }
  for (const s of map.signals) {
    if (seen.has(s.id)) errors.push(`Trùng tín hiệu "${s.id}"`)
    // Tín hiệu được nhắc tới chính nó: giữ trạng thái cũ cho tới khi có điều kiện xóa.
    seen.add(s.id); walk(s.when, s.id)
    if ((s.mode === 'timer' || s.mode === 'pulse') && !s.seconds) errors.push(`${s.id}: ${s.mode} cần seconds`)
  }
  if (map.escape) walk(map.escape.when, 'escape')
  if (map.fog) walk(map.fog.when, 'fog')
  map.flags?.forEach((f, i) => { if (f.when) walk(f.when, `cờ ${i}`)
    if (map.tiles[f.y]?.[Math.floor(f.x)] !== '#' || map.tiles[f.y - 1]?.[Math.floor(f.x)] === '#') errors.push(`Cờ ${i} không đứng trên nền đất`) })
  for (const [id, b] of Object.entries(map.barriers)) if ((b.kind === 'light' || b.kind === 'mirror') && map.tiles[b.y]?.[b.x] !== '.' && map.tiles[b.y]?.[b.x] !== 'H') errors.push(`${id} nằm trong đất`)
  for (const [id, s] of Object.entries(map.sensors)) if (s.kind === 'eye' && map.tiles[s.y - 1]?.[Math.floor(s.x)] === '#') errors.push(`${id} nằm trong đất`)
  for (const [id, b] of Object.entries(map.barriers)) {
    if ((b.kind === 'spring' || b.kind === 'ice') && Array.from({ length: b.w }, (_, i) => map.tiles[b.y]?.[b.x + i]).some((c) => c !== '#')) errors.push(`${id} không nằm trên nền đất`)
    if (b.kind === 'ring' && map.tiles[Math.floor(b.y)]?.[Math.floor(b.x)] !== '.') errors.push(`${id} nằm trong đất`)
  }
  for (const [id, s] of Object.entries(map.sensors)) if (s.up && map.tiles[s.y - 1]?.[Math.floor(s.x)] !== '#') errors.push(`${id} không gắn dưới trần`)
  const ground = (x: number, y: number) => map.tiles[y]?.[Math.floor(x)] === '#' && map.tiles[y - 1]?.[Math.floor(x)] !== '#'
  for (const [id, b] of Object.entries(map.barriers)) {
    if ((b.kind === 'belt' || b.kind === 'tramp') && !Array.from({ length: b.w }, (_, i) => ground(b.x + i, b.y)).every(Boolean)) errors.push(`${id} không nằm trên nền đất`)
    if (b.kind === 'warp') for (const p of [b, b.to]) if (map.tiles[p.y - 1]?.[Math.floor(p.x)] !== '.') errors.push(`${id}: cửa nằm trong đất`)
    if (b.kind === 'cabin' && (!map.signals.some((s) => s.id === b.drive) || (b.turn && b.w !== b.h) || (!b.turn && (b.stops?.length ?? 0) < 2))) errors.push(`${id}: phòng thiếu luật "${b.drive}", hoặc sai kích thước`)
    if ((b.kind === 'hook' || b.kind === 'magnet') && map.tiles[Math.floor(b.y)]?.[Math.floor(b.x)] === '#') errors.push(`${id} nằm trong đất`)
  }
  map.balls?.forEach((b, i) => { if (b.go && !map.signals.some((s) => s.id === b.go)) errors.push(`Cầu ${i}: không có tín hiệu "${b.go}"`) })
  if (map.toss && !map.stack) errors.push('Ném đồng đội cần stack')
  if (map.areas) {
    if (!map.view) errors.push('Màn có khu thì cần view')
    for (const [i, a] of map.areas.entries()) if (map.view && (a.w > map.view.w || a.h > map.view.h)) errors.push(`Khu ${i} lớn hơn khung nhìn`)
    for (let y = 0; y < map.tiles.length; y++) for (let x = 0; x < width; x++) if (map.tiles[y]![x] !== '#' && !map.areas.some((a) => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h)) { errors.push(`Ô ${x},${y} không thuộc khu nào`); return errors }
  }
  return errors
}

const PUZZLE_KEYS = new Set(['slots', 'signals', 'escape', 'marks', 'rope'])
/** Kiểm tra cả tệp: bản đồ, và hai bộ luật với mọi cách phân vai. */
export function validateLevel(file: LevelFile): string[] {
  const errors: string[] = []
  for (const mode of ['coop2', 'coop3'] as const) {
    const cfg: CoopConfig = file[mode], n = mode === 'coop2' ? 2 : 3
    for (const k of Object.keys(cfg)) if (!PUZZLE_KEYS.has(k)) errors.push(`${mode}: không được có "${k}", hai chế độ phải dùng chung bản đồ`)
    if (cfg.slots.length !== n) errors.push(`${mode}: cần ${n} vai`)
    for (const a of ROLES) for (const b of ROLES) for (const c of n === 3 ? ROLES : [undefined]) {
      const team = c ? [a, b, c] : [a, b]
      if (new Set(team).size === n) errors.push(...validateMap(compileLevel(file, team)).map((e) => `${mode} ${team.join('+')}: ${e}`))
    }
  }
  return [...new Set(errors)]
}
