import { compileLevel, ROLES, validateLevel, type LevelFile } from '@trio/game-core'
import { draw, SKETCHES } from './world.ts'
import lab from './data/lab.json' with { type: 'json' }
import temple from './data/temple.json' with { type: 'json' }
import training from './data/training.json' with { type: 'json' }

function load(raw: unknown): LevelFile {
  const file = raw as LevelFile
  const errors = validateLevel(file)
  if (errors.length) throw new Error(`Level "${file.id}" sai dữ liệu:\n${errors.join('\n')}`)
  return file
}

type Drawn = keyof typeof SKETCHES
const DRAWN = Object.keys(SKETCHES) as Drawn[]
const drawn = Object.fromEntries(DRAWN.map((id) => [id, load(draw(SKETCHES[id]))])) as Record<Drawn, LevelFile>
/** Theo thứ tự chơi. */
export const levels = { training: load(training), temple: load(temple), ...drawn, lab: load(lab) }
export type LevelId = keyof typeof levels
const order = Object.keys(levels) as LevelId[]
/** Màn kế tiếp; màn cuối thì không có. */
export const nextLevel = Object.fromEntries(order.slice(1).map((id, i) => [order[i]!, id])) as Partial<Record<LevelId, LevelId>>
/** Sân tập, không có puzzle nên giống nhau với mọi đội. */
export const trainingLevel = compileLevel(levels.training, ROLES)
