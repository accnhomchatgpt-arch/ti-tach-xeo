import { compileLevel, ROLES, type LevelMap } from '@trio/game-core'
import { levels, type LevelId } from '@trio/levels'
import { ANIMS, drawCharacter } from './characters.ts'
import { drawBackdrop, drawTerrain } from './scenery.ts'

/** Cảnh nền cho trang chủ và phòng chờ, vẽ một lần. */
export function drawVista(cv: HTMLCanvasElement) {
  cv.width = 1360; cv.height = 760
  const c = cv.getContext('2d')!; c.scale(40, 40); drawBackdrop(c, 34, 19)
}

const thumbs = new Map<LevelId, HTMLCanvasElement>()
/** Ảnh nhỏ của một màn, vẽ từ chính bản đồ của nó. */
export function levelThumb(id: LevelId): HTMLCanvasElement {
  let art = thumbs.get(id)
  if (!art) {
    const map = compileLevel(levels[id], [...ROLES]), W = map.tiles[0]!.length, H = map.tiles.length, k = 240 / W
    art = document.createElement('canvas'); art.width = 240; art.height = Math.round(H * k)
    const c = art.getContext('2d')!; c.scale(k, k); drawBackdrop(c, W, H, id)
    // Vẽ đất lên tấm riêng, vì hồ được khoét khỏi đất.
    const land = document.createElement('canvas'); land.width = art.width; land.height = art.height
    const l = land.getContext('2d')!; l.scale(k, k); drawTerrain(l, map)
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(land, 0, 0); thumbs.set(id, art)
  }
  const cv = document.createElement('canvas'); cv.width = art.width; cv.height = art.height
  cv.getContext('2d')!.drawImage(art, 0, 0)
  return cv
}

/** Ba nhân vật đứng trên hồ của mình ở trang chủ. Chỉ vẽ khi đang hiện, 7 hình mỗi giây. */
export class TrioStage {
  readonly canvas = document.createElement('canvas')
  private ground = document.createElement('canvas')
  private timer = 0
  private frame = 0
  constructor() {
    const W = 11, H = 4.2, px = 64
    for (const cv of [this.canvas, this.ground]) { cv.width = W * px; cv.height = H * px }
    const c = this.ground.getContext('2d')!; c.scale(px, px); c.beginPath(); c.roundRect(0, 0, W, H, 0.5); c.clip(); c.translate(0, -0.1)
    drawTerrain(c, { tiles: ['...........', '...........', '...........', '###########'] } as unknown as LevelMap)
  }
  run(on: boolean) {
    clearInterval(this.timer); this.timer = 0
    if (!on) return
    this.draw()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.timer = window.setInterval(() => { if (!document.hidden) { this.frame++; this.draw() } }, 1000 / 7)
  }
  private draw() {
    const c = this.canvas.getContext('2d')!, px = 64
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); c.drawImage(this.ground, 0, 0)
    ROLES.forEach((role, i) => {
      // Thỉnh thoảng một người vẫy tay.
      const wave = Math.floor(this.frame / 24) % 4 === i, anim = wave ? 'victory' : 'idle'
      c.setTransform(px * 1.35, 0, 0, px * 1.35, (2 + i * 3.5) * px, 3.12 * px); drawCharacter(c, role, anim, (this.frame + i * 3) % ANIMS[anim].frames)
    })
  }
}
