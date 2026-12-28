import { ROLES, type Expr, type LevelMap, type Role, type Signal } from './types.ts'

/** Luật puzzle của một chế độ. $a, $b, $c là các vai trò trong đội; $z là nguyên tố vắng mặt (chỉ có ở đội 2 người). */
export interface CoopConfig {
  slots: string[]
  signals: Signal[]
  escape?: { when: Expr; seconds: number }
  /** Độ dài mỗi đoạn dây nối trong chế độ này. */
  rope?: number
  /** Chữ hiện trên nút và trên bảng trong chế độ này. */
  marks?: Record<string, string>
}
/** Tệp level: một bản đồ chung, hai bộ luật. Bộ luật không được chứa địa hình hay vị trí. */
export interface LevelFile {
  formatVersion: 2
  id: string
  name: string
  sharedMap: Omit<LevelMap, 'id' | 'name' | 'signals' | 'escape'> & { zones?: Record<string, { x: number; y: number }> }
  coop2: CoopConfig
  coop3: CoopConfig
}

/**
 * Vai $a, $b, $c trong màn này. Màn lớn chia vai theo chỗ xuất phát (dây nối, tầng hầm...), nên luôn là người xuất phát thứ nhất, thứ hai, thứ ba;
 * các màn khác theo lượt mà server đã xoay.
 */
export const seatsIn = (file: LevelFile, team: readonly Role[]): Role[] => (file.sharedMap.areas ? ROLES.filter((r) => team.includes(r)) : [...team])

/** Ghép bản đồ chung với bộ luật đúng số người. `team[0]` là vai $a, `team[1]` là $b, `team[2]` là $c. */
export function compileLevel(file: LevelFile, order: readonly Role[]): LevelMap {
  const team = seatsIn(file, order)
  const { zones: _, ...shared } = file.sharedMap
  const base: LevelMap = { ...shared, id: file.id, name: file.name, signals: [] }
  // Một mình chỉ để đi thử bản đồ, không có luật puzzle nào dành cho một người.
  if (team.length < 2) return base
  const config = team.length === 2 ? file.coop2 : file.coop3
  const bind: Record<string, string> = { z: ROLES.find((r) => !team.includes(r)) ?? '' }
  config.slots.forEach((s, i) => { bind[s] = team[i]! })
  const { signals, escape } = JSON.parse(JSON.stringify({ signals: config.signals, escape: config.escape }).replace(/\$([a-z])/g, (all, s: string) => bind[s] || all)) as Pick<CoopConfig, 'signals' | 'escape'>
  if (config.marks) base.sensors = Object.fromEntries(Object.entries(base.sensors).map(([id, s]) => [id, config.marks![id] ? { ...s, mark: config.marks![id] } : s]))
  if (config.marks && base.boards) base.boards = Object.fromEntries(Object.entries(base.boards).map(([id, b]) => [id, config.marks![id] ? { ...b, mark: config.marks![id] } : b]))
  return { ...base, signals, ...(escape && { escape }), ...(config.rope && { rope: config.rope }) }
}
