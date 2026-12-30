import type { LevelMap } from '@trio/game-core'

type Ctx = CanvasRenderingContext2D
/** Ngẫu nhiên cố định theo tọa độ, để cảnh luôn giống nhau mỗi lần tải. */
const rnd = (x: number, y: number, k = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n) }

/** Sắc riêng của từng màn: phủ lên trời và lên đất bằng đúng nét vẽ chung. */
interface Theme { sky: [string, string]; ground: string }
const THEMES: Record<string, Theme> = {
  shrine: { sky: ['#ffb05a66', '#ffe9a855'], ground: '#c2543a3d' },
  chains: { sky: ['#1d2b5ccc', '#3f7f95a8'], ground: '#33508a78' },
  prism: { sky: ['#4a2c7ab8', '#ffcf6b80'], ground: '#ffc83a45' },
  fortress: { sky: ['#5b7ea6a0', '#d8e4ee90'], ground: '#5f7390a0' },
  skygarden: { sky: ['#8fd8ff70', '#ffffff70'], ground: '#7fc46a50' },
  springs: { sky: ['#ff9ed080', '#fff0b090'], ground: '#ff8fb050' },
  avalanche: { sky: ['#9cc4ecb0', '#f2fbffc0'], ground: '#5f86b4a8' },
  handhold: { sky: ['#ff9a6a90', '#ffd9a090'], ground: '#8a5a8a58' },
  funfair: { sky: ['#4a3a9ab8', '#ff9ec7a8'], ground: '#a05ac850' },
  liars: { sky: ['#2a2452e0', '#6f5a98d0'], ground: '#b08a7060' },
  mine: { sky: ['#4a3a3cc8', '#b08a62a0'], ground: '#5a4a4a90' },
  clock: { sky: ['#34407ec0', '#b9a8d8a0'], ground: '#5b659480' },
  counterweight: { sky: ['#a8803ca0', '#f0d9a0a0'], ground: '#94743a70' },
  volcano: { sky: ['#4a1822d8', '#e0603cb0'], ground: '#5c2a2c98' },
  bonds: { sky: ['#e2688fa0', '#ffc48aa0'], ground: '#a04a8a58' },
  stilts: { sky: ['#7fd4ff70', '#fff3c080'], ground: '#d8904a40' },
  gifts: { sky: ['#ff8fa880', '#ffe0c890'], ground: '#c0506a45' },
  buses: { sky: ['#5a9ae080', '#ffe9a0a0'], ground: '#5a6a9058' },
  circus: { sky: ['#a03a7ab0', '#ffc870a0'], ground: '#c0486058' },
  lasers: { sky: ['#1a2050d8', '#5a3a90b0'], ground: '#3a3a7888' },
  leash: { sky: ['#8a6ad090', '#ffd0e0a0'], ground: '#7a5aa850' },
  popcorn: { sky: ['#ff9a5a90', '#fff0b8a0'], ground: '#e0a84050' },
  boxes: { sky: ['#9a7a5a90', '#f0dcb8a0'], ground: '#8a6a4a68' },
  glacier: { sky: ['#7ab4e8b0', '#f0fcffc0'], ground: '#6a96c0a8' },
  signs: { sky: ['#f0c06080', '#fff4d0a0'], ground: '#9a8a4050' },
  gondola: { sky: ['#6ac0e080', '#ffe0b0a0'], ground: '#7a8a9a70' },
  basket: { sky: ['#ffa04a90', '#ffe4a0a0'], ground: '#b8683a55' },
  umbrella: { sky: ['#4a6a8ac8', '#a8c4d0b0'], ground: '#4a7a8a78' },
  clothesline: { sky: ['#a0e0d880', '#fff8e0a0'], ground: '#60a89058' },
  baton: { sky: ['#e0605090', '#ffd890a0'], ground: '#a8485058' },
  weigh: { sky: ['#b89a5aa0', '#f4e4b8a0'], ground: '#8a783c68' },
  trampolines: { sky: ['#b070e890', '#ffd0f0a0'], ground: '#9a60c850' },
  silence: { sky: ['#141a3ce8', '#4a5a88c0'], ground: '#34406a98' },
  gears: { sky: ['#6a5040b8', '#d8b080a0'], ground: '#6a584a90' },
  cargo: { sky: ['#3a80a0a0', '#e8d8b0a0'], ground: '#5a707080' },
  slamdoors: { sky: ['#8a3040b0', '#f0a880a0'], ground: '#8a404870' },
  anchor: { sky: ['#1a5a80c8', '#80d0d8a8'], ground: '#2a6a8080' },
  flood: { sky: ['#2a4a70d0', '#7aa8c0b0'], ground: '#3a607890' },
  lighthouse: { sky: ['#141c48e0', '#f09a70a0'], ground: '#40487098' },
  canopy: { sky: ['#3a9a5a98', '#e8f8b0a0'], ground: '#3f8a4a68' },
  dominoes: { sky: ['#f4f0e890', '#c8d0e8a0'], ground: '#5a5a7070' },
  pendulums: { sky: ['#503a7ab8', '#e8b8d0a0'], ground: '#6a508a78' },
  catapult: { sky: ['#d8a86090', '#fff0c8a0'], ground: '#a0784a60' },
  gauntlet: { sky: ['#80262cb8', '#f0a060a8'], ground: '#78383c80' },
  chaingang: { sky: ['#6a7078b0', '#d8c8b0a0'], ground: '#5a606880' },
  bomb: { sky: ['#40202ad0', '#ff9040a8'], ground: '#60303888' },
  twinmaze: { sky: ['#206a5ab0', '#a8e8c0a0'], ground: '#2f7a6878' },
  rooftops: { sky: ['#ff806aa0', '#ffd8a0a0'], ground: '#90506068' },
  mansion: { sky: ['#20183ce4', '#705098c0'], ground: '#483a68a0' },
  skytrain: { sky: ['#4aa0f090', '#ffc8d8a0'], ground: '#6a7ab060' },
  giant: { sky: ['#80b86090', '#f8f0b0a0'], ground: '#6a905068' },
  reactor: { sky: ['#102c38e0', '#40b890a0'], ground: '#2a5a5a98' },
  spider: { sky: ['#2a2040d8', '#a880b8b0'], ground: '#58487890' },
  meltdown: { sky: ['#300c14e4', '#ff5a30b0'], ground: '#582028a8' },
  carnival: { sky: ['#6a3ac0a8', '#ffb0c8a8'], ground: '#b858b058' },
  bounce: { sky: ['#ff9ed090', '#ffe9a890'], ground: '#ff80a050' },
  piggyrun: { sky: ['#7ec8a0a0', '#f4ffd0a0'], ground: '#5fa06a60' },
  windmill: { sky: ['#7fc0e8a0', '#ffffffa0'], ground: '#6f9ab078' },
  slingseat: { sky: ['#ffb06aa0', '#fff0c0a0'], ground: '#c0804868' },
  vanish: { sky: ['#6a5ac8b0', '#ffc8f0a0'], ground: '#8068c070' },
  conveyor: { sky: ['#485868c0', '#ffc878a0'], ground: '#687080a0' },
  upside: { sky: ['#3a2a78d0', '#ff9ac8a8'], ground: '#6850a888' },
  boat: { sky: ['#3088b8b0', '#c8f4f0a0'], ground: '#40809078' },
  boulder: { sky: ['#a87048b0', '#ffe0a8a0'], ground: '#98683c88' },
  deluge: { sky: ['#183c60d8', '#58b8c8b0'], ground: '#28587898' },
  collapse: { sky: ['#d86848a8', '#ffd890a8'], ground: '#a8584870' },
  hooks: { sky: ['#58a868a0', '#f0ffc8a0'], ground: '#4a905c70' },
  shadow: { sky: ['#0c1030ec', '#403c78d0'], ground: '#282c58b0' },
  lifeline: { sky: ['#6898b8b8', '#f8f8ffb0'], ground: '#60789098' },
  magnet: { sky: ['#802c48b8', '#ffc0a0a0'], ground: '#70485890' },
  house: { sky: ['#5a4890b8', '#ffd0a8a8'], ground: '#80609080' },
  turnhouse: { sky: ['#a06828b8', '#ffe0a0a0'], ground: '#90683c88' },
  fakedoor: { sky: ['#30205cd8', '#d088d0a8'], ground: '#58407c98' },
  monster: { sky: ['#180c28ec', '#b03858b8'], ground: '#402848b0' },
  clockwork: { sky: ['#243058d0', '#e8b868b0'], ground: '#686070a0' },
}

export function drawBackdrop(c: Ctx, W: number, H: number, id = '') {
  drawSky(c, W, H)
  const t = THEMES[id]
  if (!t) return
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.sky[0]); g.addColorStop(1, t.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, H)
}
function drawSky(c: Ctx, W: number, H: number) {
  const sky = c.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#5cc8f2'); sky.addColorStop(0.55, '#b9ecf5'); sky.addColorStop(1, '#fdf3cf')
  c.fillStyle = sky; c.fillRect(0, 0, W, H)
  const sun = c.createRadialGradient(W * 0.78, H * 0.16, 0, W * 0.78, H * 0.16, W * 0.42)
  sun.addColorStop(0, '#fffbe0'); sun.addColorStop(0.16, '#fff3b0cc'); sun.addColorStop(1, '#fff3b000')
  c.fillStyle = sun; c.fillRect(0, 0, W, H)
  // Tia nắng
  c.save(); c.translate(W * 0.78, H * 0.16); c.fillStyle = '#ffffff20'
  for (let i = 0; i < 9; i++) { c.rotate(0.7); c.beginPath(); c.moveTo(0, 0); c.lineTo(-1.6, W); c.lineTo(1.6, W); c.fill() }
  c.restore()
  // Mây
  c.fillStyle = '#ffffffd0'
  for (const [x, y, s] of [[4, 2.6, 1], [13, 4.2, 0.7], [20.5, 2.2, 0.8], [29, 7.6, 1], [6, 8.6, 0.8]] as const)
    for (const [dx, dy, r] of [[-1, 0.1, 0.55], [0, -0.2, 0.8], [0.9, 0.1, 0.6]] as const) { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, r * s * 1.3, r * s, 0, 0, 7); c.fill() }
  // Đồi xa, đồi gần
  for (const [base, amp, col, f] of [[H * 0.62, 1.6, '#9bdcc4', 0.32], [H * 0.78, 1.3, '#6cc79c', 0.47]] as const) {
    c.beginPath(); c.moveTo(0, H)
    for (let x = 0; x <= W; x += 0.5) c.lineTo(x, base + Math.sin(x * f + base) * amp + Math.sin(x * f * 2.3) * amp * 0.3)
    c.lineTo(W, H); c.fillStyle = col; c.fill()
  }
  // Cột đền cổ mờ phía xa
  for (const [x, top, w] of [[3.4, 8.4, 1.1], [7.2, 9.6, 1], [14, 7.6, 1.2], [19.6, 8.8, 1.1], [26.4, 7.9, 1.2]] as const) {
    c.fillStyle = '#f7e6bf'; c.fillRect(x, top, w, H)
    c.fillStyle = '#e6cd98'; for (let i = 0.22; i < w - 0.1; i += 0.28) c.fillRect(x + i, top + 0.5, 0.09, H)
    c.fillStyle = '#fff3d6'; c.beginPath(); c.roundRect(x - 0.22, top - 0.1, w + 0.44, 0.5, 0.12); c.fill()
  }
  c.fillStyle = '#dff5f070'; c.fillRect(0, 0, W, H)
}

/** Vẽ đất. `part` giới hạn vào một vùng ô, để màn lớn được chia thành nhiều tấm vừa sức điện thoại. */
export function drawTerrain(c: Ctx, map: LevelMap, part?: { x: number; y: number; w: number; h: number }) {
  const at = (x: number, y: number) => map.tiles[y]?.[x] ?? '#'
  const H = map.tiles.length, W = map.tiles[0]!.length
  const x0 = Math.max(0, (part?.x ?? 0) - 2), x1 = Math.min(W, part ? part.x + part.w + 2 : W), y0 = Math.max(0, (part?.y ?? 0) - 2), y1 = Math.min(H, part ? part.y + part.h + 2 : H)
  const each = (fn: (x: number, y: number, t: string) => void) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) fn(x, y, at(x, y)) }
  // Bóng đổ nhẹ tạo chiều sâu
  c.save(); c.shadowColor = '#23315c55'; c.shadowBlur = 14; c.shadowOffsetY = 7; c.fillStyle = '#c58a4a'
  c.beginPath(); each((x, y, t) => { if (t === '#' || 'FWA'.includes(t)) c.rect(x, y, 1, 1) }); c.fill(); c.restore()
  each((x, y, t) => {
    if (t !== '#' && !'FWA'.includes(t)) return
    const deep = Math.min(3, [1, 2, 3].findIndex((d) => at(x, y - d) !== '#') + 1 || 4)
    c.fillStyle = ['#e2ad67', '#d59c58', '#c68b4b', '#b97e42'][deep - 1] ?? '#b97e42'; c.fillRect(x - 0.01, y - 0.01, 1.02, 1.02)
  })
  // Gạch đá so le
  each((x, y, t) => {
    if (t !== '#') return
    const odd = y % 2
    if ((x + odd) % 2 === 0) {
      const w = at(x + 1, y) === '#' ? 2 : 1
      c.fillStyle = rnd(x, y) > 0.5 ? '#ffffff1c' : '#7a431812'
      c.beginPath(); c.roundRect(x + 0.05, y + 0.05, w - 0.1, 0.9, 0.12); c.fill()
      c.strokeStyle = '#8a551f38'; c.lineWidth = 0.05; c.stroke()
    }
    if (rnd(x, y, 3) > 0.86) { c.strokeStyle = '#8a551f55'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(x + 0.2, y + 0.3); c.lineTo(x + 0.45, y + 0.5); c.lineTo(x + 0.4, y + 0.75); c.stroke() }
  })
  // Viền tối ở mép dưới và mép bên
  each((x, y, t) => {
    if (t !== '#') return
    c.fillStyle = '#7d4a1c'
    if (at(x, y + 1) !== '#') c.fillRect(x, y + 0.9, 1, 0.1)
    c.fillStyle = '#7d4a1c66'
    if (at(x - 1, y) === '.') c.fillRect(x, y, 0.07, 1)
    if (at(x + 1, y) === '.') c.fillRect(x + 0.93, y, 0.07, 1)
  })
  // Cỏ, hoa trên mặt đất; dây leo dưới trần
  each((x, y, t) => {
    if (t !== '#') return
    const above = at(x, y - 1)
    if (y > 0 && (above === '.' || above === 'H')) {
      c.fillStyle = '#3f9e3f'; c.beginPath(); c.moveTo(x - 0.02, y); c.lineTo(x + 1.02, y); c.lineTo(x + 1.02, y + 0.2)
      for (let i = 0; i < 4; i++) c.quadraticCurveTo(x + 1 - i * 0.25 - 0.12, y + 0.26 + rnd(x, y, i) * 0.16, x + 1 - (i + 1) * 0.25, y + 0.2)
      c.fill()
      c.fillStyle = '#7ed957'; c.fillRect(x - 0.01, y - 0.02, 1.02, 0.13)
      if (rnd(x, y, 9) > 0.55) for (let i = 0; i < 3; i++) { const bx = x + 0.2 + i * 0.13; c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx, y - 0.14, bx + (i - 1) * 0.12, y - 0.24); c.quadraticCurveTo(bx + 0.07, y - 0.1, bx + 0.09, y); c.fillStyle = '#58bf47'; c.fill() }
      if (rnd(x, y, 5) > 0.84) {
        const fx = x + 0.72, fy = y - 0.27; c.strokeStyle = '#3f9e3f'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(fx, y); c.lineTo(fx, fy); c.stroke()
        c.fillStyle = rnd(x, y, 6) > 0.5 ? '#ff8fc0' : '#ffffff'; for (let a = 0; a < 5; a++) { c.beginPath(); c.arc(fx + Math.cos(a * 1.257) * 0.08, fy + Math.sin(a * 1.257) * 0.08, 0.06, 0, 7); c.fill() }
        c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(fx, fy, 0.05, 0, 7); c.fill()
      }
    }
    if (at(x, y + 1) === '.' && rnd(x, y, 7) > 0.72) {
      const len = 0.5 + rnd(x, y, 8) * 0.8, vx = x + 0.5; c.strokeStyle = '#3f9e3f'; c.lineWidth = 0.05
      c.beginPath(); c.moveTo(vx, y + 1); c.quadraticCurveTo(vx + 0.15, y + 1 + len / 2, vx, y + 1 + len); c.stroke()
      c.fillStyle = '#69cc4c'; for (let d = 0.15; d < len; d += 0.2) { c.beginPath(); c.ellipse(vx + 0.1 * (Math.round(d * 5) % 2 ? 1 : -1), y + 1 + d, 0.1, 0.055, 0.5, 0, 7); c.fill() }
    }
  })
  const theme = THEMES[map.id]
  if (theme) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = theme.ground; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.restore() }
  // Vực: tối dần xuống đáy, để biết là rơi xuống thì không lên được.
  for (let x = x0; x < x1; x++) if (at(x, H - 1) === '.') {
    const g = c.createLinearGradient(0, H - 3, 0, H); g.addColorStop(0, '#23315c00'); g.addColorStop(0.55, '#23315c99'); g.addColorStop(1, '#141c3af0')
    c.fillStyle = g; c.fillRect(x - 0.01, H - 3, 1.02, 3)
  }
  // Lòng hồ
  each((x, y, t) => {
    const col = ({ F: ['#ffb02e', '#d92b12'], W: ['#5cc9ff', '#1463c8'], A: ['#c8f23c', '#3f9010'] } as Record<string, [string, string]>)[t]
    if (!col) return
    const g = c.createLinearGradient(0, y, 0, y + 1); g.addColorStop(0, col[0]); g.addColorStop(1, col[1])
    c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fillRect(x - 0.01, y - 0.05, 1.02, 0.25); c.restore()
    c.fillStyle = g; c.fillRect(x - 0.01, y + 0.17, 1.02, 0.85)
    c.fillStyle = '#6b3d15'
    if (at(x - 1, y) === '#') c.fillRect(x - 0.08, y, 0.1, 1); if (at(x + 1, y) === '#') c.fillRect(x + 0.98, y, 0.1, 1)
    c.fillRect(x - 0.05, y + (at(x, y + 1) === '#' ? 0.96 : 0.84), 1.1, at(x, y + 1) === '#' ? 0.1 : 0.17)
  })
  // Thang gỗ
  each((x, y, t) => {
    if (t !== 'H') return
    c.fillStyle = '#704014'; c.fillRect(x + 0.1, y, 0.14, 1); c.fillRect(x + 0.76, y, 0.14, 1)
    for (const r of [0.2, 0.7]) { c.fillStyle = '#704014'; c.fillRect(x + 0.1, y + r - 0.02, 0.8, 0.18); c.fillStyle = '#d99b4e'; c.fillRect(x + 0.14, y + r, 0.72, 0.1) }
    c.fillStyle = '#e8b063'; c.fillRect(x + 0.13, y, 0.05, 1); c.fillRect(x + 0.79, y, 0.05, 1)
  })
}
