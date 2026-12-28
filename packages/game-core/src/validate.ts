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
  const standing = { spawns: map.spawns, exits: map.exits, sensors: Object.values(map.sensors), crates: map.crates }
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
    if ('held' in e && (!known('plate')(e.held) || (e.by && !ROLES.includes(e.by as never)))) errors.push(`${where}: không có nút "${e.held}" hoặc nhân vật "${e.by}"`)
    if ('not' in e) return walk(e.not, where)
    if ('aboard' in e && map.barriers[e.aboard]?.kind !== 'mover') errors.push(`${where}: không có nền di chuyển "${e.aboard}"`)
    if ('clock' in e && !(e.on > 0 && e.on < e.clock)) errors.push(`${where}: nhịp cần 0 < on < clock`)
    if ('lever' in e && !known('lever')(e.lever)) errors.push(`${where}: không có cần "${e.lever}"`)
    if ('signal' in e && !seen.has(e.signal)) errors.push(`${where}: tín hiệu "${e.signal}" phải khai báo trước`)
    if ('collected' in e && e.collected !== 'all' && !ROLES.includes(e.collected as never)) errors.push(`${where}: vật phẩm của "${e.collected}"?`)
  }
  for (const s of map.signals) {
    if (seen.has(s.id)) errors.push(`Trùng tín hiệu "${s.id}"`)
    walk(s.when, s.id); seen.add(s.id)
    if (s.mode === 'timer' && !s.seconds) errors.push(`${s.id}: timer cần seconds`)
  }
  if (map.escape) walk(map.escape.when, 'escape')
  return errors
}

const PUZZLE_KEYS = new Set(['slots', 'signals', 'escape', 'marks'])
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
