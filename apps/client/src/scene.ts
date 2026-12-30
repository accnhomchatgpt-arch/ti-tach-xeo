import Phaser from 'phaser'
import { BODY_H, cloneState, compileLevel, createState, DIED_TICKS, DT, NO_INPUT, POOL_SURFACE, RESETTING_TICKS, ROLES, ropeOn, ropePath, step, toysOf, type GameEvent, type GameState, type Input, type LevelFile, type LevelMap, type Box, type PlayerState, type Role } from '@trio/game-core'
import { ANIMS, FEET, FRAME_H, FRAME_W, frameCanvas, type Anim } from './characters.ts'
import { Rig } from './camera.ts'
import { Machines, paintMachines } from './machines.ts'
import type { Cue } from './sound.ts'
import type { Netplay } from './netplay.ts'
import { drawBackdrop, drawTerrain } from './scenery.ts'

/** Số điểm ảnh cho mỗi ô trong thế giới game; camera phóng theo độ nét màn hình. */
export const T = 40
const ART = 70 // độ nét của hình vẽ, tính theo điểm ảnh mỗi ô
export const COLOR: Record<Role, number> = { fire: 0xff5a24, water: 0x2f9bf0, acid: 0x7bd021 }
const QUALITY = [2, 1.5, 1, 0.75]
const LIQUID = { F: { role: 'fire', body: 0xff7a1c, foam: 0xffe14a }, W: { role: 'water', body: 0x3fb4ff, foam: 0xe6faff }, A: { role: 'acid', body: 0x9be022, foam: 0xf0ff9a } } as const

export interface GameHooks {
  readInput(role: Role): Input
  onState(state: GameState): void
  onEvent(event: GameEvent): void
  onReady(): void
  onDraw(now: number): void
  onWin(state: GameState): void
  /** Tiếng động suy ra từ hình đang vẽ; `role` là người gây ra, nếu có. */
  onCue(cue: Cue, role?: Role): void
  /** Nút bấm của nhân vật mình khi chơi mạng. */
  readMine(): Input
}

interface Avatar { sprite: Phaser.GameObjects.Image; anim: Anim; time: number; frame: number; /** Còn đưa tay gạt cần trong chừng này giây. */ act: number; tag: Phaser.GameObjects.Text }
interface Pool { x: number; y: number; w: number; kind: keyof typeof LIQUID }

/** Những thứ có tiếng máy lúc bắt đầu và dừng. */
const LIFTS = new Set(['mover', 'magnet', 'cabin'])
/** Dây ngắn tới mức này thì vẽ thành hai cánh tay nắm nhau. */
const HANDS = 4
export class GameScene extends Phaser.Scene {
  state!: GameState
  private prev!: GameState
  private acc = 0
  private winDelay = 0
  private avatars = new Map<Role, Avatar>()
  private gems: Phaser.GameObjects.Image[] = []
  private cover!: Phaser.GameObjects.Rectangle
  private exits: { role: Role; glow: Phaser.GameObjects.Image }[] = []
  private pools: Pool[] = []
  private liquid!: Phaser.GameObjects.Graphics
  private burst!: Record<'dust' | 'spark', Phaser.GameObjects.Particles.ParticleEmitter>
  roles: Role[] = [...ROLES]

  paused = false
  /** Có khi đang chơi mạng: trạng thái do lớp mạng cung cấp thay vì tự mô phỏng. */
  link: Netplay | null = null
  /** 'all': thấy cả màn; 'follow': phóng to theo nhân vật `focus`. */
  view: 'all' | 'follow' = 'all'
  focus: Role = 'fire'
  /** Tên hiện trên đầu lúc mới vào màn, và có đánh dấu nhân vật của mình hay không. */
  names: Partial<Record<Role, string>> | null = null
  mark = false
  private marker!: Phaser.GameObjects.Image
  private crateMoving: number[] = []
  private crateFalling = new Set<number>()
  private moverMoving = new Map<string, boolean>()
  private lastPhase = ''
  private lastSecond = 0
  private arrows = new Map<Role, Phaser.GameObjects.Image>()
  private bubbles: Phaser.GameObjects.Particles.ParticleEmitter[] = []

  // Độ nét tự hạ khi máy không theo kịp. Mỗi mức là số điểm ảnh vẽ trên một điểm ảnh CSS.
  private displayW = 0
  private density = 1
  private quality = 0
  private fps = { time: 0, frames: 0, before: 0, settled: false }

  map: LevelMap
  /** Thứ tự nhận vai $a, $b, $c trong puzzle. Khi có mạng, server quyết định và xoay vòng. */
  slots: Role[] = [...ROLES]
  private machines!: Machines

  constructor(private file: LevelFile, readonly hooks: GameHooks) { super('game'); this.map = compileLevel(file, this.roles) }

  /** Đổi sang màn khác. */
  open(file: LevelFile) {
    this.file = file
    this.map = compileLevel(file, this.team(this.roles))
    if (this.cover) this.scene.restart()
  }
  private team = (roles: Role[]) => this.slots.filter((r) => roles.includes(r))
  rotateSlots() { this.slots.push(this.slots.shift()!) }

  /** Phần thấy được trong một khung hình, tính bằng ô: cả màn, hoặc một khu của màn lớn. */
  get frame() { return this.map.view ?? { w: this.map.tiles[0]!.length, h: this.map.tiles.length } }
  /** Chiều rộng khung chơi tính theo CSS px. Chỉ vẽ đúng số điểm ảnh màn hình cần. */
  setDisplay(cssWidth: number) {
    this.displayW = cssWidth
    if (!this.cover) return
    const { w, h } = this.frame, W = w * T, H = h * T
    const ratio = Math.min(devicePixelRatio || 1, QUALITY[this.quality]!)
    this.density = Math.min(2, Math.max(0.3, (cssWidth * ratio) / W))
    // Chữ và mũi tên giữ nguyên cỡ trên màn hình, dù cả màn chơi được thu nhỏ.
    const px = W / cssWidth
    this.marker.setDisplaySize(18 * px, 14 * px)
    for (const a of this.avatars.values()) a.tag.setFontSize(Math.round(15 * px))
    this.scale.resize(Math.round(W * this.density), Math.round(H * this.density))
    this.cameras.main.setSize(this.scale.width, this.scale.height)
  }

  /** Hạ độ nét khi dưới 48 hình/giây. Nếu hạ mà không nhanh hơn (ví dụ máy giới hạn 30) thì trả lại như cũ. */
  private watchFps(deltaMs: number) {
    const f = this.fps
    if (f.settled || deltaMs > 500) return
    f.time += deltaMs; f.frames++
    if (f.time < 2000) return
    const now = (f.frames * 1000) / f.time
    f.time = f.frames = 0
    if (f.before && now < f.before * 1.08) { this.quality--; f.settled = true }
    else if (now >= 48) { f.before = 0; return }
    else if (this.quality < QUALITY.length - 1) {
      // Bỏ qua những mức không thực sự giảm trên màn hình này
      do this.quality++; while (QUALITY[this.quality]! >= (devicePixelRatio || 1) && this.quality < QUALITY.length - 1)
      f.before = now
    }
    else { f.settled = true; for (const b of this.bubbles) b.stop() }
    this.setDisplay(this.displayW)
  }

  /** Màn rộng hơn khung hình: camera phải đi theo, và có bản đồ. */
  get large() { return !!this.map.areas }
  private rig = new Rig()
  private look = { x: 0, y: 0 }
  private lastZoom = 0
  /** Chân từng người đúng như đang vẽ, tính bằng ô. */
  spots() { return this.state.players.map((p) => { const s = this.avatars.get(p.role)!.sprite; return { role: p.role, x: s.x / T, y: s.y / T + (p.up ? BODY_H : 0) } }) }

  private aim(dt: number) {
    const { w, h } = this.frame, cam = this.cameras.main
    const W = this.map.tiles[0]!.length, H = this.map.tiles.length, zoom = this.view === 'follow' ? Math.max(1, h / 11) : 1
    cam.setZoom(this.density * zoom)
    const vw = (w * T) / zoom, vh = (h * T) / zoom, i = Math.max(0, this.state.players.findIndex((p) => p.role === this.focus)), me = this.state.players[i]!, at = this.spots()[i]!
    if (zoom !== this.lastZoom || this.state.phase === 'LEVEL_RESETTING') { this.lastZoom = zoom; this.rig.cut() }
    this.rig.step(dt, { x: at.x, y: at.y - 1, steady: me.grounded || me.climbing || !!me.grip || !!me.hang }, { w: w / zoom, h: h / zoom }, { x: 0, y: 0, w: W, h: H })
    this.look.x = this.rig.x * T; this.look.y = this.rig.y * T
    cam.centerOn(this.look.x, this.look.y)
    this.backdrop?.setPosition(this.look.x - vw / 2, this.look.y - vh / 2).setDisplaySize(vw, vh)
    this.machines.toys.shadow(this.map, this.state, this.look.x - vw / 2, this.look.y - vh / 2, vw, vh, (n) => this.avatars.get(this.state.players[n]!.role)!.sprite)
    this.peek(vw, vh, zoom)
    // Mũi tên chỉ đồng đội đang ở ngoài khung nhìn
    for (const [role, a] of this.arrows) {
      const s = this.avatars.get(role)!.sprite, dx = s.x - this.look.x, dy = s.y - T * 0.7 - this.look.y
      const out = Math.max(Math.abs(dx) / (vw / 2), Math.abs(dy) / (vh / 2))
      a.setVisible(s.visible && out > 1.02)
      if (a.visible) a.setPosition(this.look.x + Phaser.Math.Clamp(dx, -vw / 2 + 24, vw / 2 - 24), this.look.y + Phaser.Math.Clamp(dy, -vh / 2 + 24, vh / 2 - 24)).setRotation(Math.atan2(dy, dx))
    }
  }
  /** Ô nhỏ ở góc cho thấy đồng đội đang ở khu khác. */
  private lens = new Map<Role, Phaser.Cameras.Scene2D.Camera>()
  private rim!: Phaser.GameObjects.Graphics
  private peek(vw: number, vh: number, zoom: number) {
    this.rim.clear()
    if (!this.map.areas) return
    const used = { left: 0, right: 0 }, shown: { x: number; y: number }[] = [], px = this.scale.width, w = Math.round(px * 0.21), h = Math.round(w * 0.6), gap = Math.round(px * 0.012)
    for (const role of ROLES) {
      const s = this.avatars.get(role)!.sprite, cam = this.lens.get(role)
      const far = this.roles.includes(role) && role !== this.focus && (Math.abs(s.x - this.look.x) > vw / 2 || Math.abs(s.y - T - this.look.y) > vh / 2) && !shown.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < T * 4)
      if (!far) { cam?.setVisible(false); continue }
      shown.push({ x: s.x, y: s.y })
      const side = s.x < this.look.x ? 'left' : 'right', row = used[side]++, x = side === 'left' ? gap : px - gap - w, y = gap + row * (h + gap * 1.5)
      const c = cam ?? this.cameras.add(x, y, w, h).setBackgroundColor('#cfeef6')
      if (!cam) { this.lens.set(role, c); c.ignore([...(this.machines.toys.dark ? [this.machines.toys.dark] : []), this.rim, this.marker, ...(this.backdrop ? [this.backdrop] : []), ...this.arrows.values()]) }
      c.setVisible(true).setViewport(x, y, w, h).setZoom(w / (11 * T)).centerOn(s.x, s.y - T)
      const u = 1 / (this.density * zoom), b = 4 * (px / this.displayW)
      this.rim.fillStyle(COLOR[role], 1).fillRoundedRect(this.look.x - vw / 2 + (x - b) * u, this.look.y - vh / 2 + (y - b) * u, (w + b * 2) * u, (h + b * 2) * u, 5 * u)
    }
  }
  private backdrop: Phaser.GameObjects.Image | null = null
  private ties!: Phaser.GameObjects.Graphics

  create() {
    const W = this.map.tiles[0]!.length, H = this.map.tiles.length
    // Vào màn khác thì dựng lại cảnh; hình nhân vật và đồ vật dùng chung nên chỉ vẽ một lần.
    this.gems = []; this.exits = []; this.pools = []; this.bubbles = []; this.avatars.clear(); this.arrows.clear()
    for (const k of this.textures.getTextureKeys()) if (k === 'back' || k.startsWith('terrain')) this.textures.remove(k)
    const { w: VW, h: VH } = this.frame, big = !!this.map.areas
    this.paint('back', VW, VH, 40, (c) => drawBackdrop(c, VW, VH, this.map.id))
    // Màn lớn chia đất thành nhiều tấm, không tấm nào quá cỡ ảnh mà điện thoại vẽ được.
    const tile = big ? { w: 34, h: 22, px: 48 } : { w: W, h: H, px: 64 }, parts: Box[] = []
    for (let y = 0; y < H; y += tile.h) for (let x = 0; x < W; x += tile.w) parts.push({ x, y, w: Math.min(tile.w, W - x), h: Math.min(tile.h, H - y) })
    // Đất của phòng biết đi do phòng tự vẽ.
    const rooms = toysOf(this.map, 'cabin').map(([, b]) => b), land = rooms.length ? { ...this.map, tiles: this.map.tiles.map((r, y) => [...r].map((t, x) => (rooms.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ? '.' : t)).join('')) } : this.map
    parts.forEach((p, n) => this.paint(`terrain${n}`, p.w, p.h, tile.px, (c) => { c.translate(-p.x, -p.y); drawTerrain(c, land, p) }))
    if (!this.textures.exists('cast')) { this.makeSmallArt(); paintMachines((...a) => this.paint(...a)); this.makeCharacters() }
    const back = this.add.image(0, 0, 'back').setOrigin(0).setDisplaySize(VW * T, VH * T)
    this.backdrop = big ? back : null; this.lens.clear(); this.lastZoom = 0
    parts.forEach((p, n) => this.add.image(p.x * T, p.y * T, `terrain${n}`).setOrigin(0).setDisplaySize(p.w * T, p.h * T))

    for (const e of this.map.exits) {
      const glow = this.add.image(e.x * T, (e.y - 0.9) * T, 'glow').setTint(COLOR[e.role]).setBlendMode('ADD').setDisplaySize(T * 4, T * 4).setAlpha(0)
      this.add.image(e.x * T, e.y * T, `door-${e.role}`).setOrigin(0.5, 1).setDisplaySize(T * 1.7, T * 2.2)
      this.exits.push({ role: e.role, glow })
    }
    this.machines = new Machines(this)
    this.ties = this.add.graphics()
    this.rim = this.add.graphics().setDepth(11)
    this.gems = this.map.gems.map((g) => this.add.image(g.x * T, g.y * T, `gem-${g.role}`).setDisplaySize(T * 0.75, T * 0.75))
    for (const role of ROLES) this.avatars.set(role, { sprite: this.add.image(0, 0, 'cast', `${role}-idle-0`).setOrigin(0.5, FEET / FRAME_H).setDisplaySize(FRAME_W * T, FRAME_H * T), anim: 'idle', time: 0, frame: 0, act: 0,
      tag: this.add.text(0, 0, '', { fontFamily: "'Baloo 2 Variable', 'Segoe UI', system-ui, sans-serif", fontStyle: '700', color: '#ffffff', stroke: '#23315c', strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(8).setVisible(false) })
    this.liquid = this.add.graphics()

    this.map.tiles.forEach((row, y) => { for (const m of row.matchAll(/F+|W+|A+/g)) this.pools.push({ x: m.index, y, w: m[0].length, kind: m[0][0] as Pool['kind'] }) })
    for (const p of this.pools) this.bubbles.push(this.add.particles(p.x * T, (p.y + 0.2) * T, 'dot', {
      x: { min: 6, max: p.w * T - 6 }, speedY: { min: -40, max: -14 }, speedX: { min: -8, max: 8 }, gravityY: p.kind === 'W' ? 50 : -6,
      scale: { start: p.kind === 'A' ? 0.28 : 0.2, end: 0 }, alpha: { start: 0.95, end: 0.2 }, lifespan: 1100, frequency: 420 / p.w, tint: LIQUID[p.kind].foam,
    }))
    const emitter = (o: object) => this.add.particles(0, 0, 'dot', { emitting: false, ...o })
    this.burst = {
      dust: emitter({ speed: { min: 20, max: 70 }, angle: { min: 200, max: 340 }, scale: { start: 0.35, end: 0 }, alpha: { start: 0.8, end: 0 }, lifespan: 380, tint: 0xfff3d6 }),
      spark: emitter({ speed: { min: 60, max: 210 }, scale: { start: 0.42, end: 0 }, lifespan: 650, gravityY: 260 }),
    }
    // Màn che khi cả đội làm lại; độ mờ tính từ trạng thái màn nên mọi máy khớp nhau.
    this.cover = this.add.rectangle(0, 0, W * T, H * T, 0xfffdf5).setOrigin(0).setAlpha(0).setDepth(10)
    for (const r of ROLES) this.arrows.set(r, this.add.image(0, 0, 'arrow').setTint(COLOR[r]).setDisplaySize(30, 30).setVisible(false).setDepth(9))
    this.marker = this.add.image(0, 0, 'marker').setDepth(8).setVisible(false)
    this.setDisplay(this.displayW || VW * T)
    this.restart(this.roles)
    this.hooks.onReady()
  }

  restart(roles: Role[]) {
    this.roles = roles
    this.map = compileLevel(this.file, this.team(roles))
    this.state = createState(this.map, roles)
    this.machines.setup(this.map)
    this.prev = cloneState(this.state)
    this.acc = this.winDelay = 0
    this.crateMoving = this.map.crates.map(() => 0); this.crateFalling.clear(); this.moverMoving.clear(); this.lastPhase = ''
    for (const [role, a] of this.avatars) a.sprite.setVisible(roles.includes(role))
    this.hooks.onState(this.state)
  }

  override update(_: number, deltaMs: number) {
    if (this.paused) { this.acc = 0; this.aim(0); return }
    this.watchFps(deltaMs)
    if (this.link) {
      const v = this.link.frame(deltaMs, this.hooks.readMine)
      this.state = v.state; this.prev = v.prev
      for (const e of v.events) this.play(e)
      this.hooks.onState(this.state)
      this.draw(deltaMs / 1000, v.k)
      this.aim(deltaMs / 1000)
      return
    }
    // Vật lý luôn chạy 60 nhịp/giây; hình được nội suy giữa hai nhịp nên màn hình 90/120 Hz vẫn mượt.
    this.acc = Math.min(this.acc + deltaMs / 1000, 0.1)
    while (this.acc >= DT) {
      this.acc -= DT
      this.prev = cloneState(this.state)
      const inputs = Object.fromEntries(this.roles.map((r) => [r, this.hooks.readInput(r) ?? NO_INPUT]))
      for (const e of step(this.map, this.state, inputs)) this.play(e)
    }
    this.hooks.onState(this.state)
    if (this.state.phase === 'LEVEL_COMPLETE' && this.winDelay >= 0) {
      this.winDelay += deltaMs
      if (this.winDelay > 1300) { this.winDelay = -1; this.hooks.onWin(this.state) }
    }
    this.draw(deltaMs / 1000, this.acc / DT)
    this.aim(deltaMs / 1000)
  }

  private play(e: GameEvent) {
    this.hooks.onEvent(e)
    if (e.type === 'phase') {
      if (e.phase === 'LEVEL_COMPLETE') for (const p of this.state.players) this.spark(COLOR[p.role], p.x, p.y - 1, 26)
      return
    }
    if (e.type === 'signal' || e.type === 'sensor') {
      const spot = e.type === 'sensor' ? this.map.sensors[e.id] : undefined
      if (spot && e.on) {
        this.spark(this.machines.colorOf(e.id), spot.x, spot.y - 0.2, 8)
        // Người đứng gần cần nhất đưa tay gạt.
        const near = spot.kind === 'lever' ? this.state.players.filter((p) => !p.dead && Math.hypot(p.x - spot.x, p.y - spot.y) < 1.6).sort((p, q) => Math.abs(p.x - spot.x) - Math.abs(q.x - spot.x))[0] : undefined
        if (near) this.avatars.get(near.role)!.act = 0.6
      }
      const bar = e.type === 'signal' ? this.map.barriers[e.id] : undefined
      if (bar && bar.kind !== 'beam' && e.on) {
        const color = this.machines.barrierColor(e.id)
        if (bar.kind === 'door') { this.spark(color, bar.x + 0.5, bar.y + bar.h, 8); this.burst.dust.emitParticleAt((bar.x + 0.5) * T, (bar.y + bar.h) * T, 8) }
        else if (bar.kind === 'mirror') this.spark(color, bar.x + 0.5, bar.y + 0.5, 8)
        else if ('w' in bar) for (let i = 0.5; i < bar.w; i++) this.spark(color, bar.x + i, bar.y + 0.1, 3)
      }
      return
    }
    if (e.type === 'flag') { const f = this.map.flags![e.flag]!; for (let i = 0; i < 3; i++) this.spark([0xffc93c, 0xffffff, 0xff7ac0][i]!, f.x, f.y - 1.8, 14); return }
    if (!('x' in e)) return
    const x = e.x * T, y = e.y * T
    if (e.type === 'jump' || e.type === 'land') this.burst.dust.emitParticleAt(x, y, e.type === 'land' ? 9 : 5)
    if (e.type === 'spring') { this.machines.bounce(this.map, e.x, e.y); this.machines.toys.bounce(this.map, e.x, e.y); this.burst.dust.emitParticleAt(x, y, 14); this.spark(0xff7ac0, e.x, e.y - 0.2, 10) }
    if (e.type === 'toss') { this.burst.dust.emitParticleAt(x, y, 12); this.spark(0xffc93c, e.x, e.y, 10) }
    if (e.type === 'grip') this.spark(0xffc93c, e.x, e.y - 1.4, 6)
    if (e.type === 'warp') { this.spark(0x9a5be8, e.x, e.y - 0.8, 18); this.spark(0xffffff, e.x, e.y - 0.8, 8) }
    if (e.type === 'stuck' || e.type === 'free') this.spark(0xff8ad0, e.x, e.y - 0.3, 14)
    if (e.type === 'bump') { this.spark(0xffc93c, e.x, e.y - 0.7, 14); this.burst.dust.emitParticleAt(x, y, 10) }
    if (e.type === 'break') { this.spark(0xcfa38e, e.x, e.y, 36); this.burst.dust.emitParticleAt(x, y, 24); this.cameras.main.shake(260, 0.006) }
    if (e.type === 'gem') this.spark(COLOR[e.role], e.x, e.y, 16)
    if (e.type === 'death') this.spark(e.cause === 'laser' || e.cause === 'fog' ? 0xb35de0 : e.cause === 'air' ? 0x7fe6ff : e.cause === 'ball' ? 0xc8203c : COLOR[e.cause === 'fall' ? e.role : e.cause], e.x, e.y - 0.4, 28)
  }

  private spark(color: number, x: number, y: number, n: number) {
    this.burst.spark.setParticleTint(color).emitParticleAt(x * T, y * T, n)
  }

  private animOf(p: PlayerState): Anim {
    if (p.dead) return 'death'
    if (p.stuck > 0) return 'interact'
    if (this.state.phase === 'LEVEL_COMPLETE') return 'victory'
    if (p.climbing || p.hang || p.grip) return 'climb'
    if (!p.grounded) return p.vy < 0 ? 'jump' : 'fall'
    if (Math.abs(p.vx) > 0.6) return 'run'
    return this.avatars.get(p.role)!.act > 0 ? 'interact' : 'idle'
  }

  private draw(dt: number, k: number) {
    const now = this.time.now / 1000
    this.state.players.forEach((p, i) => {
      const a = this.avatars.get(p.role)!, q = this.prev.players[i]!
      const anim = this.animOf(p), { frames, fps } = ANIMS[anim]
      if (anim !== a.anim) { a.anim = anim; a.time = 0 }
      if (anim !== 'climb' || p.vy < 0 || p.hang === 2) a.time += dt
      a.act = Math.max(0, a.act - dt)
      const n = Math.floor(a.time * fps), frame = anim === 'death' ? Math.min(n, frames - 1) : n % frames
      // Hai lần chạm đất trong một vòng chạy, hai lần bám trong một vòng leo.
      if (frame !== a.frame) {
        if (anim === 'run' && frame % 4 === 2) { this.hooks.onCue('step', p.role); if (frame === 2) this.burst.dust.emitParticleAt(p.x * T, p.y * T, 1) }
        if (anim === 'climb' && frame % 2 === 1) this.hooks.onCue('climb', p.role)
        a.frame = frame
      }
      // Không nội suy khi màn vừa reset, nếu không nhân vật sẽ trượt ngang màn hình.
      const t = Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 1 ? 1 : k
      // Đi trên trần thì lộn ngược: chân bám vào trần.
      a.sprite.setFrame(`${p.role}-${anim}-${frame}`).setFlipX(p.facing < 0).setFlipY(p.up).setOrigin(0.5, p.up ? 1 - FEET / FRAME_H : FEET / FRAME_H)
        .setPosition((q.x + (p.x - q.x) * t) * T, (q.y + (p.y - q.y) * t - (p.up ? BODY_H : 0)) * T)
    })
    this.machines.draw(this.map, this.state, this.prev, k, now)
    this.machines.toys.draw(this.map, this.state, this.prev, (a, b) => (Math.abs(a - b) > 0.3 ? b : a + (b - a) * k), now, this.state.players.map((p) => this.avatars.get(p.role)!.sprite))
    this.hooks.onDraw(now)
    this.drawRope()
    this.label(now)
    this.listen(dt)
    // Vật phẩm hiện hay ẩn luôn đọc từ trạng thái, nên reset là hiện lại ngay.
    this.gems.forEach((g, i) => {
      const { role, y } = this.map.gems[i]!
      g.setVisible(!this.state.gems[i] && (role === 'team' || this.roles.includes(role))).setY((y + Math.sin(now * 2.4 + i) * 0.08) * T)
    })
    const { phase, phaseTicks } = this.state
    this.cover.setAlpha(phase === 'PLAYER_DIED' ? Math.max(0, 1 - (DIED_TICKS - phaseTicks) / 14) : phase === 'LEVEL_RESETTING' ? 1 - phaseTicks / RESETTING_TICKS : 0)
    for (const e of this.exits) e.glow.setAlpha(this.state.players.some((p) => p.role === e.role && p.atExit) ? 0.75 + Math.sin(now * 5) * 0.2 : 0)

    const g = this.liquid.clear()
    for (const pool of this.pools) {
      const { body, foam } = LIQUID[pool.kind], x0 = pool.x * T, n = pool.w * 5, dx = (pool.w * T) / n
      const wave = (i: number) => (pool.y + POOL_SURFACE + 0.04 + Math.sin(i * 0.9 + now * 3) * 0.045 + Math.sin(i * 0.5 - now * 2) * 0.03) * T
      g.fillStyle(body, 0.72).beginPath().moveTo(x0, (pool.y + 0.62) * T)
      for (let i = 0; i <= n; i++) g.lineTo(x0 + i * dx, wave(i))
      g.lineTo(x0 + pool.w * T, (pool.y + 0.62) * T).closePath().fillPath()
      g.lineStyle(3, foam, 1).beginPath().moveTo(x0, wave(0))
      for (let i = 1; i <= n; i++) g.lineTo(x0 + i * dx, wave(i))
      g.strokePath()
    }
  }

  /** Dây nối giữa các thắt lưng: chùng thì võng xuống, căng thì thẳng và sáng lên. Ai đang ghì có hai vệt chân bám đất. */
  private drawRope() {
    const g = this.ties.clear()
    if (!ropeOn(this.map, this.state)) return
    const spots = this.state.players.map((p) => { const s = this.avatars.get(p.role)!.sprite; return { x: s.x / T, y: s.y / T - 0.62 } }), L = this.map.rope!
    for (let i = 0; i + 1 < spots.length; i++) {
      const path = ropePath(this.map, spots[i]!, spots[i + 1]!, L * 2) ?? [spots[i]!, spots[i + 1]!]
      // Dây ngắn là hai người nắm tay nhau: mỗi người một cánh tay co giãn, găng trắng ở giữa.
      if (L <= HANDS && path.length === 2) {
        const [u, v] = path as [{ x: number; y: number }, { x: number; y: number }], sag = Math.max(0, L - Math.hypot(v.x - u.x, v.y - u.y)) * 0.16, m = { x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 + sag }
        for (const [w, dark] of [[14, true], [9, false]] as const) for (const [o, k] of [[u, i], [v, i + 1]] as const) g.lineStyle(w, dark ? 0x3a2a4a : COLOR[this.state.players[k]!.role], 1).lineBetween(o.x * T, o.y * T, m.x * T, m.y * T)
        g.fillStyle(0x3a2a4a, 1).fillCircle(m.x * T, m.y * T, 13).fillStyle(0xffffff, 1).fillCircle(m.x * T, m.y * T, 10)
        continue
      }
      const long = path.slice(1).reduce((n, q, j) => n + Math.hypot(q.x - path[j]!.x, q.y - path[j]!.y), 0), slack = Math.max(0, L - long), tight = slack < 0.15
      for (const [w, c] of [[9, 0x3a2a4a], [5, tight ? 0xff9d3c : 0xffe08a]] as const) {
        g.lineStyle(w, c, 1).beginPath().moveTo(path[0]!.x * T, path[0]!.y * T)
        path.slice(1).forEach((q, j) => {
          const o = path[j]!, sag = path.length === 2 ? Math.min(0.5, slack * 0.35) : 0
          for (let t = 1; t <= 10; t++) g.lineTo((o.x + ((q.x - o.x) * t) / 10) * T, (o.y + ((q.y - o.y) * t) / 10 + sag * 4 * (t / 10) * (1 - t / 10)) * T)
        })
        g.strokePath()
      }
    }
    for (const p of this.state.players) if (p.brace && !p.grip) {
      const s = this.avatars.get(p.role)!.sprite
      g.lineStyle(5, 0xffc93c, 1); for (const d of [-1, 1]) g.beginPath().arc(s.x + d * 0.55 * T, s.y - 0.05 * T, 0.2 * T, Math.PI, 0).strokePath()
    }
  }

  /** Mũi tên trên đầu nhân vật của mình; tên đồng đội trong mấy giây đầu. */
  private label(now: number) {
    const { phase, time } = this.state, live = phase === 'LEVEL_READY' || phase === 'PLAYING', intro = !!this.names && live && time < 4 * 60
    const mine = this.avatars.get(this.focus)!, px = this.marker.displayHeight / 14
    const placed: { x: number; y: number }[] = [{ x: mine.sprite.x, y: mine.sprite.y - T * 1.72 }]
    for (const [role, a] of this.avatars) {
      const name = intro && role !== this.focus && this.roles.includes(role) ? this.names![role] : undefined
      a.tag.setVisible(!!name)
      if (name) { if (a.tag.text !== name) a.tag.setText(name); 
        // Đứng sát nhau thì xếp tên thành từng dòng.
        const { x } = a.sprite; let y = a.sprite.y - T * 1.72
        while (placed.some((o) => Math.abs(o.x - x) < 90 * px && Math.abs(o.y - y) < 19 * px)) y -= 20 * px
        placed.push({ x, y }); a.tag.setPosition(x, y)
      }
    }
    this.marker.setVisible(this.mark && live && this.roles.includes(this.focus) && this.roles.length > 1)
    this.marker.setPosition(mine.sprite.x, mine.sprite.y - T * 1.75 - (6 + Math.sin(now * 4) * 2) * px)
  }

  /** Tiếng động của hộp, thang máy, đếm ngược và lúc cả đội trở lại, suy ra từ hai trạng thái liên tiếp. */
  private listen(dt: number) {
    const { state: s, prev: q } = this
    if (s.phase !== this.lastPhase) {
      if (this.lastPhase === 'LEVEL_RESETTING' && s.phase === 'LEVEL_READY') for (const p of s.players) this.spark(COLOR[p.role], p.x, p.y - 0.7, 10)
      this.lastPhase = s.phase; this.moverMoving.clear()
    }
    if (s.phase !== 'PLAYING') return
    s.crates.forEach((c, i) => {
      const o = q.crates[i]!
      if (c.lost || o.lost) return
      if (c.vy > 3) this.crateFalling.add(i)
      else if (c.vy === 0 && this.crateFalling.delete(i)) { this.hooks.onCue('thud'); this.burst.dust.emitParticleAt(c.x * T, c.y * T, 12) }
      const moved = Math.abs(c.x - o.x)
      this.crateMoving[i] = moved > 0.01 && moved < 0.5 ? 0.1 : Math.max(0, this.crateMoving[i]! - dt)
      if (this.crateMoving[i]! > 0 && c.vy === 0) this.hooks.onCue('push')
    })
    for (const [id, m] of Object.entries(s.movers)) {
      const was = this.moverMoving.get(id), moving = Math.abs(m.at - q.movers[id]!.at) > 0.002 && m.at > 0 && m.at < 1 && LIFTS.has(this.map.barriers[id]?.kind ?? '')
      if (was !== undefined && was !== moving) this.hooks.onCue('lift')
      this.moverMoving.set(id, moving)
    }
    // Năm giây cuối của lúc thoát hiểm thì gõ nhịp.
    const second = s.escape > 0 ? Math.ceil(s.escape / 60) : 0
    if (second !== this.lastSecond) { if (second > 0 && second <= 5) this.hooks.onCue('tick'); this.lastSecond = second }
  }

  // ---------- Tạo hình lúc tải trang ----------
  paint(key: string, w: number, h: number, px: number, fn: (c: CanvasRenderingContext2D) => void) {
    const cv = document.createElement('canvas'); cv.width = Math.ceil(w * px); cv.height = Math.ceil(h * px)
    const c = cv.getContext('2d')!; c.scale(px, px); fn(c)
    this.textures.addCanvas(key, cv)
  }

  private makeCharacters() {
    const list = ROLES.flatMap((role) => (Object.keys(ANIMS) as Anim[]).flatMap((anim) => Array.from({ length: ANIMS[anim].frames }, (_, i) => ({ role, anim, i }))))
    const fw = Math.ceil(FRAME_W * ART), fh = Math.ceil(FRAME_H * ART), cols = 13
    const atlas = document.createElement('canvas'); atlas.width = atlas.height = 2048 // lũy thừa của 2 để dùng được mipmap, hình thu nhỏ không bị răng cưa
    const c = atlas.getContext('2d')!, tmp = document.createElement('canvas')
    list.forEach((f, n) => c.drawImage(frameCanvas(f.role, f.anim, f.i, ART, tmp), (n % cols) * fw, Math.floor(n / cols) * fh))
    const tex = this.textures.addCanvas('cast', atlas)!
    list.forEach((f, n) => tex.add(`${f.role}-${f.anim}-${f.i}`, 0, (n % cols) * fw, Math.floor(n / cols) * fh, fw, fh))
  }

  private makeSmallArt() {
    const css = (n: number) => '#' + n.toString(16).padStart(6, '0')
    this.paint('dot', 0.5, 0.5, 64, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(0.25, 0.25, 0.23, 0, 7); c.fill() })
    this.paint('arrow', 1, 1, 64, (c) => { c.lineJoin = 'round'; c.beginPath(); c.moveTo(0.92, 0.5); c.lineTo(0.2, 0.12); c.lineTo(0.36, 0.5); c.lineTo(0.2, 0.88); c.closePath(); c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 0.12; c.fill(); c.stroke() })
    this.paint('marker', 0.9, 0.7, 64, (c) => { c.lineJoin = 'round'; c.beginPath(); c.moveTo(0.1, 0.1); c.lineTo(0.8, 0.1); c.lineTo(0.45, 0.58); c.closePath(); c.fillStyle = '#ffc93c'; c.strokeStyle = '#23315c'; c.lineWidth = 0.16; c.stroke(); c.fill() })
    this.paint('glow', 2, 2, 64, (c) => { const g = c.createRadialGradient(1, 1, 0, 1, 1, 1); g.addColorStop(0, '#ffffffcc'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 2, 2) })
    // Mỗi nguyên tố một dáng vật phẩm: ngọn lửa, giọt nước, bình axít. Phân biệt được cả khi không nhìn rõ màu.
    const outline: Record<Role, (c: CanvasRenderingContext2D) => void> = {
      fire: (c) => { c.moveTo(0.5, 0.06); c.bezierCurveTo(0.54, 0.3, 0.86, 0.4, 0.82, 0.66); c.bezierCurveTo(0.8, 1, 0.2, 1, 0.18, 0.66); c.bezierCurveTo(0.17, 0.52, 0.26, 0.46, 0.3, 0.34); c.bezierCurveTo(0.38, 0.4, 0.38, 0.46, 0.4, 0.5); c.bezierCurveTo(0.5, 0.36, 0.44, 0.2, 0.5, 0.06) },
      water: (c) => { c.moveTo(0.5, 0.06); c.bezierCurveTo(0.6, 0.32, 0.82, 0.46, 0.82, 0.64); c.bezierCurveTo(0.82, 1, 0.18, 1, 0.18, 0.64); c.bezierCurveTo(0.18, 0.46, 0.4, 0.32, 0.5, 0.06) },
      acid: (c) => { c.moveTo(0.38, 0.1); c.lineTo(0.62, 0.1); c.lineTo(0.61, 0.38); c.lineTo(0.86, 0.78); c.quadraticCurveTo(0.9, 0.93, 0.76, 0.93); c.lineTo(0.24, 0.93); c.quadraticCurveTo(0.1, 0.93, 0.14, 0.78); c.lineTo(0.39, 0.38) },
    }
    const dark: Record<Role, string> = { fire: '#8c1d0c', water: '#0f3f8f', acid: '#2d5c0a' }
    for (const r of ROLES) {
      this.paint(`gem-${r}`, 1, 1, 80, (c) => {
        const g = c.createLinearGradient(0.2, 0, 0.7, 1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, css(COLOR[r])); g.addColorStop(1, dark[r])
        c.beginPath(); outline[r](c); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#ffffff'; c.lineWidth = 0.13; c.stroke(); c.fillStyle = g; c.fill(); c.strokeStyle = dark[r]; c.lineWidth = 0.05; c.stroke()
        c.fillStyle = '#ffffffd0'; c.beginPath(); c.ellipse(0.36, 0.66, 0.05, 0.12, 0.3, 0, 7); c.fill()
      })
      this.paint(`door-${r}`, 1.7, 2.2, 80, (c) => {
        c.lineJoin = 'round'; const arch = (m: number) => { c.beginPath(); c.moveTo(m, 2.2); c.lineTo(m, 0.85); c.quadraticCurveTo(m, m, 0.85, m); c.quadraticCurveTo(1.7 - m, m, 1.7 - m, 0.85); c.lineTo(1.7 - m, 2.2); c.closePath() }
        arch(0.05); c.fillStyle = '#fff0cd'; c.fill(); c.strokeStyle = '#8a551f'; c.lineWidth = 0.07; c.stroke()
        const g = c.createLinearGradient(0, 0.2, 0, 2.2); g.addColorStop(0, css(COLOR[r])); g.addColorStop(1, dark[r]); arch(0.26); c.fillStyle = g; c.fill(); c.strokeStyle = dark[r]; c.lineWidth = 0.05; c.stroke()
        c.save(); c.translate(0.45, 0.72); c.scale(0.8, 0.8); c.beginPath(); outline[r](c); c.closePath(); c.fillStyle = '#ffffffe8'; c.fill(); c.restore()
      })
    }
    this.paint('gem-team', 1, 1, 80, (c) => { c.beginPath(); c.moveTo(0.5, 0.1); c.lineTo(0.9, 0.45); c.lineTo(0.5, 0.92); c.lineTo(0.1, 0.45); c.closePath(); c.fillStyle = '#b35de0'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.08; c.stroke() })
  }
}
