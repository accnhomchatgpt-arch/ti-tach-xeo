import type { Role } from '@trio/game-core'

// Ba nhân vật nguyên bản, vẽ bằng Canvas lúc tải trang nên không cần file ảnh.
// Đơn vị là ô; gốc tọa độ ở giữa hai bàn chân, trục y hướng xuống, mặt quay sang phải.

export const ANIMS = {
  idle: { frames: 8, fps: 7, label: 'Đứng yên' },
  run: { frames: 8, fps: 15, label: 'Chạy' },
  jump: { frames: 2, fps: 8, label: 'Nhảy' },
  fall: { frames: 2, fps: 8, label: 'Rơi' },
  climb: { frames: 4, fps: 8, label: 'Leo thang' },
  interact: { frames: 6, fps: 8, label: 'Tương tác' },
  death: { frames: 8, fps: 14, label: 'Chết' },
  victory: { frames: 8, fps: 10, label: 'Chiến thắng' },
} as const
export type Anim = keyof typeof ANIMS

export const FRAME_W = 2.2, FRAME_H = 2.4, FEET = 2.2

interface Pose {
  bob: number; lean: number; sx: number; sy: number
  legs: [number, number]; arms: [number, number]
  eye: 'open' | 'blink' | 'happy' | 'hurt' | 'wide'; mouth: 'smile' | 'open' | 'flat'
  back: boolean; fade: number; t: number
}

const TAU = Math.PI * 2

function poseOf(anim: Anim, i: number): Pose {
  const t = i / ANIMS[anim].frames, s = Math.sin(t * TAU), c = Math.cos(t * TAU)
  const p: Pose = { bob: 0, lean: 0, sx: 1, sy: 1, legs: [0, 0], arms: [0.25, -0.25], eye: 'open', mouth: 'smile', back: false, fade: 0, t }
  switch (anim) {
    case 'idle': return { ...p, bob: s * 0.018, sy: 1 + s * 0.018, arms: [0.3 + s * 0.08, -0.3 - s * 0.08], eye: i === 6 ? 'blink' : 'open' }
    case 'run': return { ...p, bob: -Math.abs(s) * 0.07, lean: 0.14, legs: [s * 0.95, -s * 0.95], arms: [-s * 1.1, s * 1.1] }
    case 'jump': return { ...p, lean: 0.05, sx: 0.95, sy: 1.06, legs: [0.5, -0.35 - t * 0.2], arms: [2, -1.95 - t * 0.2], mouth: 'open' }
    case 'fall': return { ...p, sx: 1.03, sy: 0.98, legs: [-0.35, 0.4 + t * 0.2], arms: [1.8 + t * 0.4, -1.8 - t * 0.4], eye: 'wide', mouth: 'open' }
    case 'climb': return { ...p, bob: Math.abs(s) * 0.03, legs: [s * 0.35, -s * 0.35], arms: [2.6 + s * 0.4, -2.6 + s * 0.4], back: true }
    case 'interact': return { ...p, lean: 0.1 + Math.max(0, s) * 0.1, legs: [-0.25, 0.25], arms: [0.4, -1.5 - Math.max(0, s) * 0.5] }
    case 'death': return { ...p, bob: -t * 0.35, sx: 1 + t * 0.15, sy: 1 - t * 0.2, legs: [0.5, -0.5], arms: [2, -2], eye: 'hurt', mouth: 'open', fade: t }
    case 'victory': return { ...p, bob: -Math.max(0, s) * 0.2, sy: 1 + s * 0.04, legs: s > 0 ? [0.35, -0.35] : [0, 0], arms: [2.1 + c * 0.2, -2.1 + c * 0.2], eye: 'happy', mouth: 'open' }
  }
}

interface Look { line: string; skin: string; blush: string; main: string; dark: string; trim: string; boot: string; iris: string }
const LOOK: Record<Role, Look> = {
  fire: { line: '#5a1410', skin: '#ffd0a1', blush: '#ff8f6b', main: '#e8391d', dark: '#a81f16', trim: '#ffd23e', boot: '#6b2a1b', iris: '#8c2a10' },
  water: { line: '#0f2c66', skin: '#d9f1ff', blush: '#ff9fb8', main: '#2f9bf0', dark: '#1464c0', trim: '#ffffff', boot: '#17479a', iris: '#0e4fae' },
  acid: { line: '#1f3d0a', skin: '#e4f7b0', blush: '#a6d84a', main: '#f4f6e4', dark: '#b9c79a', trim: '#6cc21a', boot: '#33521a', iris: '#2f7a0c' },
}

type Ctx = CanvasRenderingContext2D
const LW = 0.045

function shape(c: Ctx, fill: string | CanvasGradient, line: string, path: () => void) {
  c.beginPath(); path(); c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.lineWidth = LW; c.stroke()
}

function limb(c: Ctx, x: number, y: number, a: number, len: number, w: number, fill: string, line: string, tip: string, tipR: number) {
  c.save(); c.translate(x, y); c.rotate(a)
  c.lineCap = 'round'
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len); c.strokeStyle = line; c.lineWidth = w + LW * 2; c.stroke()
  c.strokeStyle = fill; c.lineWidth = w; c.stroke()
  shape(c, tip, line, () => c.ellipse(tipR * 0.35, len, tipR * 1.15, tipR, 0, 0, TAU))
  c.restore()
}

/** Tóc lửa: các lưỡi lửa ngả về sau, lớp ngoài đỏ, trong vàng. */
function flameHair(c: Ctx, p: Pose, line: string) {
  const w = (k: number) => Math.sin(p.t * TAU + k * 1.7) * 0.045
  const tongues = (s: number) => {
    c.moveTo(0.37 * s, -0.02)
    c.quadraticCurveTo(0.42 * s, -0.3 * s, 0.24 * s + w(0), -0.52 * s)
    c.quadraticCurveTo(0.2 * s, -0.38 * s, 0.1 * s, -0.38 * s)
    c.quadraticCurveTo(0.08 * s, -0.62 * s, -0.1 * s + w(1), -0.8 * s)
    c.quadraticCurveTo(-0.08 * s, -0.55 * s, -0.2 * s, -0.42 * s)
    c.quadraticCurveTo(-0.3 * s, -0.5 * s, -0.42 * s + w(2), -0.56 * s)
    c.quadraticCurveTo(-0.36 * s, -0.36 * s, -0.4 * s, -0.2 * s)
    c.quadraticCurveTo(-0.5 * s, -0.18 * s, -0.56 * s + w(3), -0.1 * s)
    c.quadraticCurveTo(-0.42 * s, 0.02, -0.36 * s, 0.12)
    c.closePath()
  }
  const g = c.createLinearGradient(0, 0.05, 0, -0.75); g.addColorStop(0, '#ff8a1f'); g.addColorStop(1, '#e5281a')
  shape(c, g, line, () => tongues(1))
  c.beginPath(); tongues(0.68); c.fillStyle = '#ffc62e'; c.fill()
}

/** Tóc sóng nước: mái cong và đuôi tóc hình ngọn sóng phía sau. */
function waveHairBack(c: Ctx, p: Pose, line: string) {
  const w = Math.sin(p.t * TAU) * 0.05
  const g = c.createLinearGradient(-0.3, -0.2, -0.65, 0.5); g.addColorStop(0, '#1f7fe0'); g.addColorStop(1, '#6fd6ff')
  shape(c, g, line, () => {
    c.moveTo(-0.18, -0.3)
    c.bezierCurveTo(-0.66, -0.42, -0.82, 0.05 + w, -0.6, 0.34 + w)
    c.bezierCurveTo(-0.68, 0.42 + w, -0.82, 0.4 + w, -0.88, 0.32 + w)
    c.bezierCurveTo(-0.84, 0.6 + w, -0.5, 0.62 + w, -0.42, 0.34)
    c.bezierCurveTo(-0.36, 0.2, -0.38, 0.05, -0.28, 0)
    c.closePath()
  })
}
function waveHairFront(c: Ctx, line: string) {
  shape(c, '#2389ea', line, () => {
    c.moveTo(0.38, 0.0)
    c.bezierCurveTo(0.46, -0.32, 0.2, -0.46, -0.04, -0.44)
    c.bezierCurveTo(-0.34, -0.42, -0.46, -0.18, -0.4, 0.2)
    c.bezierCurveTo(-0.3, 0.16, -0.24, 0.02, -0.22, -0.08)
    c.bezierCurveTo(0.0, -0.06, 0.12, -0.14, 0.18, -0.22)
    c.bezierCurveTo(0.22, -0.1, 0.3, -0.04, 0.38, 0.0)
    c.closePath()
  })
  c.beginPath(); c.moveTo(-0.28, -0.2); c.quadraticCurveTo(-0.14, -0.36, 0.08, -0.35); c.strokeStyle = '#a5e4ff'; c.lineWidth = 0.05; c.lineCap = 'round'; c.stroke()
  // Kẹp tóc giọt nước
  shape(c, '#e8fbff', line, () => { c.moveTo(-0.2, -0.36); c.bezierCurveTo(-0.08, -0.2, -0.12, -0.1, -0.2, -0.1); c.bezierCurveTo(-0.3, -0.1, -0.32, -0.2, -0.2, -0.36) })
}

/** Tóc chất nhầy: chỏm dựng nhọn và các giọt chảy trước trán, kèm kính bảo hộ. */
function slimeHair(c: Ctx, p: Pose, line: string, back: boolean) {
  const d = Math.sin(p.t * TAU) * 0.03
  const g = c.createLinearGradient(0, -0.7, 0, 0.1); g.addColorStop(0, '#c4f04a'); g.addColorStop(1, '#5cb315')
  shape(c, g, line, () => {
    c.moveTo(0.38, -0.02)
    c.bezierCurveTo(0.46, -0.28, 0.32, -0.42, 0.2, -0.44)
    c.lineTo(0.22 + d, -0.68); c.lineTo(0.02, -0.5)
    c.lineTo(-0.06 + d, -0.78); c.lineTo(-0.2, -0.46)
    c.lineTo(-0.4 + d, -0.6); c.lineTo(-0.38, -0.3)
    c.bezierCurveTo(-0.48, -0.12, -0.44, 0.08, -0.38, 0.16)
    if (back) { c.bezierCurveTo(-0.3, 0.34 + d, -0.2, 0.34, -0.18, 0.2); c.bezierCurveTo(-0.1, 0.4 - d, 0.06, 0.4, 0.08, 0.2); c.bezierCurveTo(0.16, 0.34 + d, 0.32, 0.3, 0.38, 0.1) }
    else {
      c.bezierCurveTo(-0.32, 0.16, -0.32, -0.02, -0.26, -0.06)
      c.bezierCurveTo(-0.2, 0.04 + d, -0.12, 0.04 + d, -0.1, -0.1)
      c.bezierCurveTo(0.0, -0.12, 0.02, 0.0 - d, 0.08, -0.01 - d)
      c.bezierCurveTo(0.14, -0.02, 0.12, -0.14, 0.2, -0.14)
      c.bezierCurveTo(0.28, -0.12, 0.3, -0.04, 0.38, -0.02)
    }
    c.closePath()
  })
  // Dây và mắt kính bảo hộ đeo trên trán
  c.beginPath(); c.moveTo(-0.42, -0.14); c.quadraticCurveTo(0, -0.32, 0.41, -0.16); c.strokeStyle = line; c.lineWidth = 0.13; c.stroke()
  if (back) return
  for (const x of [0.02, 0.26]) {
    shape(c, '#7a5cd6', line, () => c.ellipse(x, -0.24, 0.125, 0.115, 0, 0, TAU))
    c.beginPath(); c.ellipse(x - 0.03, -0.28, 0.035, 0.025, -0.6, 0, TAU); c.fillStyle = '#fff'; c.fill()
  }
}

function face(c: Ctx, p: Pose, k: Look) {
  const ey = 0.06
  for (const x of [-0.02, 0.24]) {
    c.strokeStyle = k.line; c.lineWidth = 0.05; c.lineCap = 'round'
    c.beginPath()
    if (p.eye === 'blink') { c.moveTo(x - 0.07, ey); c.lineTo(x + 0.07, ey); c.stroke() }
    else if (p.eye === 'happy') { c.arc(x, ey + 0.05, 0.08, Math.PI * 1.1, Math.PI * 1.9); c.stroke() }
    else if (p.eye === 'hurt') { c.moveTo(x - 0.06, ey - 0.07); c.lineTo(x + 0.06, ey + 0.06); c.moveTo(x + 0.06, ey - 0.07); c.lineTo(x - 0.06, ey + 0.06); c.stroke() }
    else {
      const h = p.eye === 'wide' ? 0.135 : 0.115
      c.ellipse(x, ey, 0.085, h, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.03; c.stroke()
      c.beginPath(); c.ellipse(x + 0.02, ey + 0.012, 0.052, h * 0.68, 0, 0, TAU); c.fillStyle = k.iris; c.fill()
      c.beginPath(); c.arc(x + 0.038, ey - 0.03, 0.022, 0, TAU); c.fillStyle = '#fff'; c.fill()
    }
  }
  c.fillStyle = k.blush; c.globalAlpha *= 0.75
  for (const x of [-0.13, 0.33]) { c.beginPath(); c.ellipse(x, 0.19, 0.055, 0.032, 0, 0, TAU); c.fill() }
  c.globalAlpha /= 0.75
  c.strokeStyle = k.line; c.lineWidth = 0.038; c.beginPath()
  if (p.mouth === 'open') { c.ellipse(0.12, 0.225, 0.055, 0.05, 0, 0, TAU); c.fillStyle = '#8e2440'; c.fill(); c.stroke() }
  else { c.arc(0.12, 0.17, 0.07, 0.25 * Math.PI, 0.8 * Math.PI); c.stroke() }
}

function torso(c: Ctx, role: Role, p: Pose, k: Look) {
  if (role === 'fire') {
    shape(c, k.main, k.line, () => c.roundRect(-0.2, -0.62, 0.4, 0.4, 0.12))
    shape(c, k.dark, k.line, () => c.rect(-0.2, -0.33, 0.4, 0.09))
    shape(c, k.trim, k.line, () => c.roundRect(-0.055, -0.345, 0.11, 0.11, 0.02))
    // Khăn quàng bay về phía sau
    const w = Math.sin(p.t * TAU) * 0.05
    shape(c, k.trim, k.line, () => { c.moveTo(-0.12, -0.6); c.quadraticCurveTo(-0.36, -0.62 + w, -0.52, -0.5 + w); c.lineTo(-0.47, -0.38 + w); c.quadraticCurveTo(-0.3, -0.48, -0.1, -0.48); c.closePath() })
    shape(c, k.trim, k.line, () => c.roundRect(-0.21, -0.65, 0.42, 0.13, 0.06))
  } else if (role === 'water') {
    // Áo choàng mưa xòe, viền gợn sóng
    shape(c, k.main, k.line, () => {
      c.moveTo(-0.14, -0.62); c.lineTo(0.14, -0.62); c.quadraticCurveTo(0.24, -0.4, 0.33, -0.2)
      for (let i = 0; i < 4; i++) c.quadraticCurveTo(0.33 - (i + 0.5) * 0.165, -0.1, 0.33 - (i + 1) * 0.165, -0.2)
      c.quadraticCurveTo(-0.24, -0.4, -0.14, -0.62)
    })
    c.beginPath(); c.moveTo(-0.27, -0.29); c.quadraticCurveTo(0, -0.22, 0.27, -0.29); c.strokeStyle = '#bdeaff'; c.lineWidth = 0.045; c.stroke()
    for (const y of [-0.52, -0.41]) { c.beginPath(); c.arc(0.05, y, 0.028, 0, TAU); c.fillStyle = k.trim; c.fill() }
  } else {
    shape(c, '#6a4bc4', k.line, () => c.roundRect(-0.17, -0.62, 0.34, 0.4, 0.08))
    // Áo khoác thí nghiệm mở, có lọ axít ở túi
    shape(c, k.main, k.line, () => { c.moveTo(-0.13, -0.64); c.lineTo(-0.02, -0.62); c.lineTo(-0.05, -0.18); c.lineTo(-0.29, -0.16); c.quadraticCurveTo(-0.24, -0.45, -0.13, -0.64) })
    shape(c, k.main, k.line, () => { c.moveTo(0.13, -0.64); c.lineTo(0.07, -0.62); c.lineTo(0.1, -0.18); c.lineTo(0.28, -0.16); c.quadraticCurveTo(0.24, -0.45, 0.13, -0.64) })
    if (!p.back) shape(c, k.trim, k.line, () => c.roundRect(0.13, -0.4, 0.08, 0.13, 0.03))
  }
}

export function drawCharacter(c: Ctx, role: Role, anim: Anim, frame: number) {
  const p = poseOf(anim, frame), k = LOOK[role]
  c.save()
  c.globalAlpha = 1 - p.fade * p.fade
  c.lineJoin = 'round'
  c.translate(0, p.bob); c.scale(p.sx, p.sy)
  const sleeve = k.main, hand = role === 'acid' ? k.trim : k.skin
  const [legB, legF] = p.legs, [armB, armF] = p.arms
  limb(c, -0.09, -0.27, legB, 0.19, 0.13, k.dark, k.line, k.boot, 0.095)
  // Tay giơ cao thì vươn dài hơn để không che mặt
  const reach = (a: number) => (Math.abs(a) > 1.6 ? 0.36 : 0.23)
  if (!p.back) limb(c, -0.15, -0.55, armB, reach(armB), 0.11, sleeve, k.line, hand, 0.075)
  limb(c, 0.09, -0.27, legF, 0.19, 0.13, role === 'acid' ? '#8f9d70' : k.main, k.line, k.boot, 0.095)
  c.rotate(p.lean)
  torso(c, role, p, k)
  // Đầu to kiểu hoạt hình, chiếm hơn nửa chiều cao
  c.save(); c.translate(0.02, -0.93); c.rotate(-p.lean * 0.5); c.scale(0.96, 0.96)
  if (role === 'water') waveHairBack(c, p, k.line)
  if (role === 'fire') flameHair(c, p, k.line)
  shape(c, k.skin, k.line, () => c.ellipse(0, 0, 0.385, 0.355, 0, 0, TAU))
  if (p.back) {
    if (role === 'fire') { c.save(); c.translate(0.02, 0.16); flameHair(c, p, k.line); c.restore() }
    if (role === 'water') { shape(c, '#2389ea', k.line, () => c.ellipse(0, -0.03, 0.4, 0.36, 0, 0, TAU)); waveHairBack(c, p, k.line) }
    if (role === 'acid') slimeHair(c, p, k.line, true)
  } else {
    face(c, p, k)
    if (role === 'fire') shape(c, '#ff8a1f', k.line, () => { c.moveTo(-0.37, 0.08); c.quadraticCurveTo(-0.4, -0.3, 0, -0.37); c.quadraticCurveTo(0.32, -0.34, 0.36, -0.1); c.quadraticCurveTo(0.26, -0.13, 0.2, -0.24); c.quadraticCurveTo(0.12, -0.1, -0.02, -0.09); c.quadraticCurveTo(-0.06, -0.2, -0.12, -0.22); c.quadraticCurveTo(-0.14, -0.02, -0.37, 0.08) })
    if (role === 'water') waveHairFront(c, k.line)
    if (role === 'acid') slimeHair(c, p, k.line, false)
  }
  c.restore()
  if (p.back) limb(c, -0.17, -0.55, armB, 0.26, 0.11, sleeve, k.line, hand, 0.075)
  limb(c, 0.17, -0.55, armF, p.back ? 0.26 : reach(armF), 0.11, sleeve, k.line, hand, 0.075)
  c.restore()
}

export function frameCanvas(role: Role, anim: Anim, frame: number, px: number, into?: HTMLCanvasElement) {
  const cv = into ?? document.createElement('canvas')
  cv.width = FRAME_W * px; cv.height = FRAME_H * px
  const c = cv.getContext('2d')!
  c.scale(px, px); c.translate(FRAME_W / 2, FEET)
  drawCharacter(c, role, anim, frame)
  return cv
}
