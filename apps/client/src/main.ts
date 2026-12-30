import Phaser from 'phaser'
import { canDescend, ROLES, ropeOn, seatsIn, TICK_RATE, type GameState, type Role } from '@trio/game-core'
import { levels, nextLevel, type LevelId } from '@trio/levels'
import { ANIMS, FEET, FRAME_W, drawCharacter, frameCanvas, type Anim } from './characters.ts'
import { HINTS } from './hints.ts'
import { anyOf } from './netplay.ts'
import { Controls } from './input.ts'
import { MapView } from './mapview.ts'
import { computeLayout, type Rect } from './layout.ts'
import { GameScene, T } from './scene.ts'
import { ACTIONS, assignKey, DEFAULT_KEYS, keyHint, keyName, loadKeys, loadSettings, OPTIONS, saveKeys, saveSettings, VOLUME, type Action, type Settings } from './settings.ts'
import { CAMPAIGN, current, finishSolo, isOpen, levelCards, progressText, soloDone, teamDone, type CardOptions } from './progress.ts'
import { Sound } from './sound.ts'
import { drawVista, levelThumb, TrioStage } from './vista.ts'

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E
const NAME: Record<Role, string> = { fire: 'Tách', water: 'Tí', acid: 'Xèo' }
const SHORT: Partial<Record<LevelId, string>> = { temple: 'Đền', lab: 'Phòng thử', training: 'Sân tập' }, ORDER = Object.keys(levels) as LevelId[]
/** Sân tập không đánh số; các màn còn lại từ 1. */
const LEVEL_NAME = Object.fromEntries(ORDER.map((id, i) => [id, `${i ? `${i}. ` : ''}${SHORT[id] ?? levels[id].name}`])) as Record<LevelId, string>
/** Bản đóng gói một tệp không có máy chủ nên vào thẳng chế độ chơi thử. */
const OFFLINE = import.meta.env.MODE === 'single'
/** Dành cho kiểm thử: `#debug` cho xem bên trong, `#debug-all` thì mở luôn mọi màn khi chơi một mình. */
const DEBUG = import.meta.env.DEV || location.hash.startsWith('#debug'), OPEN_ALL = location.hash === '#debug-all'
let levelId: LevelId = OFFLINE ? current(soloDone()) : 'temple'
const settings = loadSettings(), keys = loadKeys()
const sound = new Sound()
let touch = matchMedia('(pointer: coarse)').matches

const downBtn = $('btn-down'), mapBtn = $('map-btn')
const controls = new Controls(keys, { dirZone: $('dir-zone'), jumpZone: $('jump-zone'), left: $('btn-left'), right: $('btn-right'), jump: $('btn-jump'), down: downBtn })

const clock = (ticks: number) => { const s = Math.floor(ticks / TICK_RATE); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const gemText = (s: Pick<GameState, 'gems'>, r: Role | 'team') => { const own = scene.map.gems.flatMap((g, i) => (g.role === r ? [s.gems[i]] : [])); return `${own.filter(Boolean).length}/${own.length}` }
const set = (el: HTMLElement, v: string) => { if (el.textContent !== v) el.textContent = v }

/** Bảng thành tích cuối màn: ba ngôi sao và vật phẩm của từng người. */
function summary(s: Pick<GameState, 'gems' | 'time' | 'resets'>) {
  const div = (cls: string, ...kids: HTMLElement[]) => { const d = document.createElement('div'); d.className = cls; d.append(...kids); return d }
  const mine = s.gems.filter((_, i) => { const g = scene.map.gems[i]!; return g.role === 'team' || scene.roles.includes(g.role) })
  const feat = (on: boolean, text: string) => {
    const d = document.createElement('div'); d.dataset.on = String(on)
    d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l3 6.3 6.9.9-5 4.8 1.2 6.8-6.1-3.3-6.1 3.3 1.2-6.8-5-4.8 6.9-.9z"/></svg>'
    const t = document.createElement('span'); t.textContent = text; d.append(t); return d
  }
  const got = (role: Role | 'team', name: string) => { const e = document.createElement('span'); e.dataset.role = role; e.textContent = `${name} ${gemText(s, role)}`; return e }
  return [
    div('feats', feat(true, `Thoát sau ${clock(s.time)}`), feat(s.resets === 0, s.resets ? `Làm lại ${s.resets} lần` : 'Không ai gặp nạn'), feat(mine.every(Boolean), mine.every(Boolean) ? 'Nhặt đủ vật phẩm' : `Vật phẩm ${mine.filter(Boolean).length}/${mine.length}`)),
    div('got', ...scene.roles.map((r) => got(r, NAME[r])), ...(scene.map.gems.some((g) => g.role === 'team') ? [got('team', 'Chung')] : [])),
  ]
}
/** Tên người chơi theo nhân vật, chỉ có khi chơi mạng. */
let names: Partial<Record<Role, string>> | null = null

function portrait(role: Role) {
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 108
  const c = cv.getContext('2d')!
  c.scale(76, 76); c.translate(0.66, 1.72); drawCharacter(c, role, 'idle', 0)
  return cv
}

const toggleRole = (role: Role) => {
  if (view !== 'solo') return
  const on = scene.roles.includes(role)
  if (on && scene.roles.length === 1) return
  begin(ROLES.filter((r) => (r === role ? !on : scene.roles.includes(r))))
}

// Máy tính: ba thẻ lớn có hướng dẫn phím. Điện thoại: ba nút nhỏ trên cùng để chọn nhân vật điều khiển.
const cards = new Map<Role, { root: HTMLButtonElement; gems: HTMLOutputElement; hint: HTMLSpanElement; chip: HTMLButtonElement; chipGems: HTMLSpanElement }>()
for (const role of ROLES) {
  const root = document.createElement('button')
  root.className = 'card'; root.dataset.role = role; root.title = 'Bấm để thêm hoặc bớt nhân vật này'
  const text = document.createElement('div'), name = document.createElement('b'), hint = document.createElement('span'), gems = document.createElement('output')
  name.textContent = NAME[role]; text.append(name, hint); root.append(portrait(role), text, gems)
  root.onclick = () => { toggleRole(role); root.blur() }
  $('cards').append(root)
  const chip = document.createElement('button'), chipGems = document.createElement('span')
  chip.className = 'chip'; chip.dataset.role = role; chip.setAttribute('aria-label', `Điều khiển ${NAME[role]}`)
  chip.append(portrait(role), chipGems)
  chip.onclick = () => { if (view === 'solo' && scene.roles.includes(role)) select(role) }
  $('chips').append(chip)
  cards.set(role, { root, gems, hint, chip, chipGems })
}
/** Tiếng của đồng đội nhỏ hơn. Một mình trên máy tính thì điều khiển cả ba nên nghe đều nhau. */
const mineToHear = (role: Role) => (view === 'solo' && !touch) || role === controls.active
const tune = (s?: GameState) => { const play = view === 'solo' || view === 'match'; sound.music(play && (levelId === 'lab' || (levelId !== 'temple' && ORDER.indexOf(levelId) % 2 === 0)) ? 'lab' : 'temple', (play && scene.paused) || s?.phase === 'LEVEL_COMPLETE', play && s?.phase === 'PLAYING' && s.escape > 0) }
function select(role: Role) { if (controls.active !== role) { controls.clear(); controls.active = role } scene.focus = role }

const machineOf = (id: string) => { const k = scene.map.barriers[id]?.kind; return k === 'door' || k === 'bridge' || k === 'mover' || k === 'mirror' ? k : k === 'magnet' || k === 'cabin' || k === 'wind' || k === 'tank' ? 'mover' : undefined }
const quiet = <K extends string>(k?: K) => (k === 'zone' ? undefined : (k as Exclude<K, 'zone'> | undefined))
let loaded = () => {}
type Screen = 'solo' | 'home' | 'lobby' | 'match'
let view: Screen = 'solo'
const scene: GameScene = new GameScene(levels[levelId], {
  readInput: (role) => controls.read(role),
  readMine: () => { const all = anyOf(ROLES.map((r) => controls.read(r))); return $('match').hidden ? all : { left: false, right: false, jump: false, down: false } },
  onState: (s) => {
    tune(s)
    set($('clock'), clock(s.time))
    $('notice').hidden = s.phase !== 'PLAYER_DIED'
    if (s.phase === 'PLAYER_DIED') set($('notice'), `${s.failed === 'timeout' ? 'Hết giờ!' : 'Một đồng đội đã gặp nạn!'} ${s.flag < 0 ? 'Cả đội thử lại nhé!' : 'Cả đội về cờ gần nhất nhé!'}`)
    // Đồng hồ đếm ngược chung: thoát hiểm, hoặc nút có thời gian khi việc cần làm chưa xong.
    const rush = scene.map.signals.find((r) => r.mode === 'timer' && !scene.map.barriers[r.id] && s.signals[r.id]!.on && !scene.map.signals.some((q) => JSON.stringify(q.when).includes(`"signal":"${r.id}"`) && s.signals[q.id]!.on))
    const left = s.phase !== 'PLAYING' ? 0 : s.escape > 0 ? s.escape : rush ? s.signals[rush.id]!.t : 0
    $('timer').hidden = !left
    if (left) set($('timer'), `${s.escape > 0 ? 'Thoát ra trong' : 'Còn'} ${Math.ceil(left / TICK_RATE)} giây`)
    for (const [role, c] of cards) {
      const p = s.players.find((q) => q.role === role)
      c.root.setAttribute('aria-pressed', String(!!p))
      c.chip.dataset.in = String(!!p); c.chip.setAttribute('aria-pressed', String(!!p && role === controls.active))
      set(c.gems, p ? gemText(s, role) : ''); set(c.chipGems, p ? (p.atExit ? 'Xong' : gemText(s, role)) : 'Nghỉ')
      set(c.hint, p ? (p.atExit ? 'Đã tới cửa' : names ? (role === controls.active ? 'Bạn, dùng bộ phím nào cũng được' : names[role] ?? '') : keyHint(keys[role])) : 'Bấm để thêm vào')
    }
    const me = s.players.find((p) => p.role === controls.active)
    const down = !!me && canDescend(scene.map, me), brace = !!me && (ropeOn(scene.map, s) || !!scene.map.toss)
    downBtn.hidden = !((s.phase === 'PLAYING' && down) || (brace && (s.phase === 'PLAYING' || s.phase === 'LEVEL_READY'))); downBtn.classList.toggle('brace', brace && !down); downBtn.dataset.word = scene.map.toss ? 'Ném' : me?.grip ? 'Thả' : 'Ghì'
  },
  onEvent: (e) => sound.event(e, 'role' in e && !mineToHear(e.role) ? 0.45 : 1, e.type === 'signal' ? machineOf(e.id) : e.type === 'sensor' ? quiet(scene.map.sensors[e.id]?.kind) : undefined),
  onCue: (cue, role) => sound.cue(cue, role && !mineToHear(role) ? 0.4 : 1),
  onDraw: (now) => maps.frame(now),
  onReady: () => { document.getElementById('loading')?.remove(); loaded(); loaded = () => {} },
  onWin: (s) => {
    finishSolo(levelId); winTitle(levelId)
    $('win-text').replaceChildren(...summary(s))
    $('win-next').hidden = !nextLevel[levelId]; $('win-btn').classList.toggle('main', !nextLevel[levelId]); $('win-btn').textContent = 'Chơi lại, đổi vai'; $('win-btn').hidden = false; $('win-lobby').hidden = $('win-wait').hidden = true
    $('win').hidden = false; $(nextLevel[levelId] ? 'win-next' : 'win-btn').focus()
  },
})

/** Tiêu đề và dòng mở khóa ở màn kết quả, dùng cho cả chơi một mình lẫn chơi mạng. */
function winTitle(id: LevelId, counted = true) {
  const i = CAMPAIGN.indexOf(id), next = nextLevel[id]
  $('win-title').textContent = i < 0 ? 'Cả đội đã thoát!' : `Hoàn thành màn ${i + 1}!`
  $('win-open').hidden = i < 0; $('win-open').textContent = !counted ? 'Bạn chưa mở màn này nên lần thắng này không tính vào tiến trình của bạn.' : next ? `Đã mở khóa màn ${CAMPAIGN.indexOf(next) + 1}: ${levels[next].name}` : `Tuyệt vời! Cả đội đã tới màn cuối cùng.`
}

function begin(roles: Role[] = scene.roles) {
  $('win').hidden = true
  controls.clear(); scene.restart(roles)
  if (!roles.includes(controls.active)) select(roles[0]!)
  refreshMenu()
}

const size = () => ({ cols: scene.frame.w, rows: scene.frame.h })
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'stage', width: size().cols * T, height: size().rows * T, transparent: true, banner: false,
  audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
  scale: { mode: Phaser.Scale.NONE }, scene,
})
if (DEBUG) Object.assign(window, { game, scene, controls, pickLevel, levels, sound })

// ---------- Bản đồ ----------
const setMini = (on: boolean) => { settings.mini = on ? 'on' : 'off'; saveSettings(settings); maps.arrange(); refreshMenu() }
const maps = new MapView(scene, { mini: () => settings.mini === 'on', setMini, changed: () => { mapBtn.setAttribute('aria-pressed', String(maps.open)); mapBtn.querySelector('span')!.textContent = maps.open ? 'Đóng' : 'Bản đồ' } })
if (DEBUG) Object.assign(window, { maps })
// ---------- Bố cục ----------
const probe = document.createElement('div')
probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
document.body.append(probe)
const put = (el: HTMLElement, r: Rect) => { el.style.left = `${r.x}px`; el.style.top = `${r.y}px`; el.style.width = `${r.w}px`; el.style.height = `${r.h}px` }

function relayout() {
  document.body.classList.toggle('touch', touch)
  scene.mark = touch || view === 'match'
  const cs = getComputedStyle(probe), px = (k: 'paddingTop' | 'paddingRight' | 'paddingBottom' | 'paddingLeft') => parseFloat(cs[k]) || 0
  const w = innerWidth, h = innerHeight
  const { stage, controls: c } = computeLayout({
    w, h, touch, aspect: size().cols / size().rows, insets: { top: px('paddingTop'), right: px('paddingRight'), bottom: px('paddingBottom'), left: px('paddingLeft') },
    size: { small: 0.85, medium: 1, large: 1.2 }[settings.size], lift: { low: 0, mid: 1, high: 2 }[settings.lift], swap: settings.hand === 'left', brace: !!scene.map.rope || !!scene.map.toss, map: scene.large,
    bars: { top: 60, bottom: $('cards').offsetHeight },
  })
  put($('stage'), stage); scene.setDisplay(stage.w)
  Object.assign($('timer').style, { left: `${stage.x + stage.w / 2}px`, top: `${stage.y + 4}px` })
  maps.arrange(); mapBtn.hidden = !scene.large; if (c) put(mapBtn, c.map); else mapBtn.removeAttribute('style')
  $('controls').hidden = !c; document.body.dataset.place = c?.place ?? ''
  if (!c) for (const id of ['bar', 'chips']) $(id).removeAttribute('style')
  else {
    put($('dir-zone'), c.dirZone); put($('jump-zone'), c.jumpZone); put($('btn-left'), c.left); put($('btn-right'), c.right); put($('btn-jump'), c.jump)
    put(downBtn, c.down); put($('bar'), c.bar); put($('chips'), c.chips)
  }
  $('rotate').hidden = !(touch && h > w && (view === 'solo' || view === 'match'))
  refreshPause()
}
addEventListener('resize', () => { controls.clear(); relayout() })
// Một số máy báo kích thước cũ ngay lúc xoay, nên đo lại sau đó.
addEventListener('orientationchange', () => { controls.clear(); setTimeout(relayout, 250) })
// Máy lai (laptop cảm ứng): chạm lần đầu thì hiện nút.
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !touch) { touch = true; relayout(); refreshMenu() } }, true)

// Chặn cuộn, phóng to, menu giữ lâu; riêng bảng cài đặt vẫn cuộn được.
document.addEventListener('touchmove', (e) => { if (!(e.target as Element).closest?.('.sheet, .screen')) e.preventDefault() }, { passive: false })
for (const id of ['dir-zone', 'jump-zone', 'btn-down']) $(id).addEventListener('touchstart', (e) => e.preventDefault(), { passive: false })
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => { if (touch && !(e.target as Element).closest?.('input, #code')) e.preventDefault() })

// ---------- Tạm dừng và cài đặt ----------
let onBusy = (_: boolean) => {}
const SHEETS = ['menu', 'gallery', 'hint', 'levels', 'settings', 'keys']
const refreshPause = () => {
  const busy = [...SHEETS, 'rotate'].some((id) => !$(id).hidden)
  // Chơi mạng thì server cho cả đội dừng, máy này chỉ báo là mình đang bận.
  scene.paused = view === 'match' ? !scene.link || scene.link.halted : view !== 'solo' || busy
  if (scene.paused || busy) controls.clear()
  onBusy(busy); tune(scene.state)
}
const openMenu = (open: boolean) => { $('menu').hidden = !open; if (open) { refreshMenu(); $('resume-btn').focus({ preventScroll: true }) } refreshPause() }
$('pause-btn').onclick = () => openMenu(true)
mapBtn.onclick = () => { maps.show(!maps.open); mapBtn.blur() }
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || (e.target as Element).closest?.('input, .sheet') || (view !== 'solo' && view !== 'match')) return
  if (e.code === 'KeyM') maps.show(!maps.open)
  else if (e.code === 'KeyN') setMini(settings.mini === 'off')
  else if (maps.open && (e.code === 'Equal' || e.code === 'NumpadAdd')) maps.step(1)
  else if (maps.open && (e.code === 'Minus' || e.code === 'NumpadSubtract')) maps.step(-1)
  else if (maps.open && e.code === 'Escape') maps.show(false)
})
$('resume-btn').onclick = () => openMenu(false)
$('restart-btn').onclick = () => { begin(); openMenu(false) }
// Thắng rồi chơi lại thì đổi vai, để ai cũng được thử việc khác nhau.
$('win-btn').onclick = () => { if (view === 'match') onAgain(false); else { scene.rotateSlots(); begin() } }
let onAgain = (_next: boolean) => {}
$('win-next').onclick = () => { const next = nextLevel[levelId]!; if (view === 'match') onAgain(true); else { scene.rotateSlots(); pickLevel(next) } }
/** Chỉ gọi khi màn đã mở; chỗ người chơi bấm được đều đi qua bảng chọn màn hoặc nút "Màn tiếp theo" sau khi thắng. */
function pickLevel(id: LevelId) {
  levelId = id; $('win').hidden = true; controls.clear()
  scene.open(levels[id]); maps.reset(); relayout(); refreshMenu()
}
const hint = (open: boolean) => {
  const team = seatsIn(levels[levelId], scene.slots.filter((r) => scene.roles.includes(r))), name = (r?: Role) => (r ? NAME[r] : '')
  const who: Record<string, string> = { a: name(team[0]), b: name(team[1]), c: name(team[2]), z: name(ROLES.find((r) => !team.includes(r))) }
  $('hint-title').textContent = `${levels[levelId].name}: ${team.map((r) => NAME[r]).join(' + ')}`
  const steps = team.length < 2 ? ['Puzzle cần ít nhất hai nhân vật. Thêm nhân vật ở mục "Nhân vật".'] : HINTS[levelId][team.length === 2 ? 'two' : 'three']
  $('hint-list').replaceChildren(...steps.map((t) => { const li = document.createElement('li'); li.textContent = t.replace(/\{(\w)\}/g, (_, k: string) => who[k]!); return li }))
  $('hint').hidden = !open; $('menu').hidden = open; refreshPause()
}
/** Bảng chọn màn: theo tiến trình của mình khi chơi một mình, theo dữ liệu server gửi khi là Trưởng phòng. */
const fillLevels = (o: Pick<CardOptions, 'done' | 'open' | 'picked' | 'go' | 'pick'>) => {
  $('levels-progress').textContent = progressText(o.done)
  $('levels-grid').replaceChildren(...levelCards({ ...o, ids: ORDER, name: (id) => LEVEL_NAME[id], thumb: levelThumb }))
}
const showLevels = (open: boolean) => {
  if (open && view === 'solo') {
    const done = soloDone(), can = (id: LevelId) => OPEN_ALL || isOpen(done, id)
    fillLevels({ done, open: can, picked: levelId, go: 'Bắt đầu', pick: (id) => { if (can(id)) { showLevels(false); openMenu(false); pickLevel(id) } } })
  }
  $('levels').hidden = !open; $('menu').hidden = open || view !== 'solo'; refreshPause()
  if (open) ($('levels-grid').querySelector('[aria-pressed=true]') ?? $('levels-close')).scrollIntoView({ block: 'center' })
}
$('levels-close').onclick = () => showLevels(false)
$('hint-btn').onclick = () => hint(true)
$('hint-close').onclick = () => hint(false)
document.addEventListener('visibilitychange', () => { if (document.hidden) { controls.clear(); if (view === 'solo' && $('win').hidden && $('gallery').hidden && $('levels').hidden && $('hint').hidden && $('settings').hidden && $('keys').hidden) openMenu(true) } })

const canFull = document.fullscreenEnabled === true
async function goFull() {
  try {
    if (document.fullscreenElement) return void (await document.exitFullscreen())
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    await (screen.orientation as ScreenOrientation & { lock?(o: string): Promise<void> }).lock?.('landscape')
  } catch { /* trình duyệt không cho: game vẫn chơi được bình thường */ }
}
$('full-btn').onclick = goFull; $('rotate-full').onclick = goFull
$('full-btn').hidden = $('rotate-full').hidden = !canFull
$('ios-tip').hidden = canFull || window.top !== window || !/iPhone|iPod/.test(navigator.userAgent)

function row(label: string, choices: { text: string; on: boolean; pick(): void }[]) {
  const el = document.createElement('div'), box = document.createElement('div')
  el.className = 'option'; el.append(label, box)
  for (const c of choices) { const b = document.createElement('button'); b.textContent = c.text; b.setAttribute('aria-pressed', String(c.on)); b.onclick = c.pick; box.append(b) }
  return el
}
function refreshMenu() {
  const match = view === 'match'
  for (const id of ['restart-btn', 'home-btn', 'gallery-btn']) $(id).hidden = match || (id === 'home-btn' && OFFLINE)
  const list = match ? [] : [row('Màn', [{ text: `${LEVEL_NAME[levelId]} (chọn màn)`, on: false, pick: () => showLevels(true) }]),
    row('Nhân vật', ROLES.map((r) => ({ text: NAME[r], on: scene.roles.includes(r), pick: () => toggleRole(r) })))]
  const prefs: HTMLElement[] = []
  for (const [key, o] of Object.entries(OPTIONS) as [keyof Settings, { label: string; touch?: boolean; values: Record<string, string> }][])
    if (touch || !o.touch) prefs.push(row(o.label, Object.entries(o.values).map(([v, text]) => ({ text, on: settings[key] === v, pick: () => { Object.assign(settings, { [key]: v }); saveSettings(settings); apply(); sound.cue('click') } }))))
  $('options').replaceChildren(...list)
  $('set-list').replaceChildren(...prefs); $('keys-btn').hidden = touch
}
function apply() { sound.setVolume(VOLUME[settings.sfx], VOLUME[settings.music]); scene.view = settings.view; relayout(); refreshMenu() }
apply()

/** Cài đặt mở được từ menu lẫn trang chủ; đóng lại thì về đúng chỗ cũ. */
const showSettings = (open: boolean) => { if (open) refreshMenu(); $('settings').hidden = !open; $('menu').hidden = open || (view !== 'solo' && view !== 'match'); refreshPause(); if (open) $('set-close').focus({ preventScroll: true }) }
$('set-btn').onclick = $('home-set').onclick = () => showSettings(true)
$('set-close').onclick = () => showSettings(false)

let asking: { role: Role; action: Action } | null = null
function drawKeys() {
  $('keys-tip').textContent = asking ? `Bấm phím mới cho “${NAME[asking.role]}: ${ACTIONS[asking.action]}”, hoặc Esc để thôi.` : 'Bấm vào một ô rồi bấm phím muốn dùng. Khi chơi online, bộ phím nào cũng điều khiển nhân vật của bạn.'
  $('keys-grid').replaceChildren(...ROLES.map((role) => {
    const box = document.createElement('fieldset'), title = document.createElement('legend'); title.textContent = NAME[role]; box.dataset.role = role; box.append(title)
    for (const action of Object.keys(ACTIONS) as Action[]) {
      const line = document.createElement('label'), b = document.createElement('button')
      b.textContent = keyName(keys[role][action]); if (asking?.role === role && asking.action === action) { b.dataset.wait = ''; b.textContent = '…' }
      b.onclick = () => { asking = { role, action }; drawKeys() }
      line.append(ACTIONS[action], b); box.append(line)
    }
    return box
  }))
}
const showKeys = (open: boolean) => { asking = null; if (open) drawKeys(); $('keys').hidden = !open; $('settings').hidden = open; refreshPause(); scene.hooks.onState(scene.state) }
$('keys-btn').onclick = () => showKeys(true)
$('keys-close').onclick = () => showKeys(false)
$('keys-reset').onclick = () => { asking = null; Object.assign(keys, structuredClone(DEFAULT_KEYS)); saveKeys(keys); drawKeys() }
addEventListener('keydown', (e) => {
  if (!asking) return
  e.preventDefault(); e.stopImmediatePropagation()
  if (e.code && e.code !== 'Escape') { assignKey(keys, asking.role, asking.action, e.code); saveKeys(keys) }
  asking = null; drawKeys()
}, true)
document.addEventListener('click', (e) => { if ((e.target as Element).closest?.('button') && !(e.target as Element).closest('#set-list')) sound.cue('click') })

// ---------- Trang chủ và chơi qua mạng ----------
let stage: TrioStage | null = null
function show(next: Screen) {
  if (view === next) return
  view = next; document.body.dataset.screen = next
  $('home').hidden = next !== 'home'; $('lobby').hidden = next !== 'lobby'; $('match').hidden = next !== 'match'
  for (const id of [...SHEETS, 'win', 'guide']) $(id).hidden = true
  if (next === 'home') { const done = teamDone(); $('home-progress').hidden = !done.length; $('home-progress').textContent = progressText(done) }
  if (next !== 'match') { scene.link = null; scene.names = names = null }
  $('vista').hidden = next !== 'home' && next !== 'lobby'; stage?.run(next === 'home')
  relayout(); refreshMenu()
}
function openTeam(id: LevelId, slots: Role[], me: Role) {
  scene.link = null; scene.slots = [...slots]; scene.roles = ROLES.filter((r) => slots.includes(r))
  return new Promise<void>((done) => { loaded = done; pickLevel(id); select(me) })
}
if (!OFFLINE) {
  const figure = (r: Role) => frameCanvas(r, 'idle', 0, 96)
  drawVista($('vista')); stage = new TrioStage(); $('trio').append(stage.canvas)
  $('solo-btn').onclick = () => { show('solo'); void openTeam(current(soloDone()), [...ROLES], 'fire') }
  $('home-btn').onclick = () => show('home')
  $('guide-btn').onclick = () => { $('guide').hidden = false }
  $('guide-close').onclick = () => { $('guide').hidden = true }
  show('home')
  void import('./online.ts').then(({ startOnline }) => {
    const online = startOnline({ name: NAME, levelName: LEVEL_NAME, portrait: figure, show, openMatch: openTeam, summary, winTitle, cue: (c) => sound.cue(c), thumb: (id) => levelThumb(id),
      get map() { return scene.map },
      chooseLevel(o) { if (o) { fillLevels(o); showLevels(true) } else if (!$('levels').hidden) showLevels(false) },
      setLink(link, who) { scene.link = link; scene.names = names = who; refreshPause() },
      refresh: refreshPause, closeMenu: () => { for (const id of SHEETS) $(id).hidden = true; refreshPause() },
      onBusy(fn) { onBusy = fn }, onAgain(fn) { onAgain = fn } })
    if (DEBUG) Object.assign(window, { online })
  })
}

// ---------- Bảng xem hoạt ảnh ----------
let timer = 0
let cells: { role: Role; anim: Anim; cv: HTMLCanvasElement }[] = []
const makeCells = () => ROLES.flatMap((role) => (Object.keys(ANIMS) as Anim[]).map((anim) => {
  const fig = document.createElement('figure'), cap = document.createElement('figcaption'), cv = frameCanvas(role, anim, 0, 64)
  cap.textContent = ANIMS[anim].label; fig.append(cv, cap); $('gallery-grid').append(fig)
  return { role, anim, cv }
}))
function animate(now: number) {
  for (const { role, anim, cv } of cells) {
    const c = cv.getContext('2d')!, { frames, fps } = ANIMS[anim]
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height)
    c.scale(64, 64); c.translate(FRAME_W / 2, FEET); drawCharacter(c, role, anim, Math.floor((now / 1000) * fps) % frames)
  }
  timer = requestAnimationFrame(animate)
}
const gallery = (open: boolean) => {
  if (open && !cells.length) cells = makeCells()
  $('gallery').hidden = !open; $('menu').hidden = open; cancelAnimationFrame(timer); refreshPause()
  if (open) animate(performance.now())
}
$('gallery-btn').onclick = () => gallery(true)
$('gallery-close').onclick = () => gallery(false)
addEventListener('keydown', (e) => { if (e.code !== 'Escape') return; if (!$('keys').hidden) return showKeys(false); if (!$('settings').hidden) return showSettings(false); if (view !== 'solo' && view !== 'match') return; if (!$('gallery').hidden) gallery(false); else if (!$('levels').hidden) showLevels(false); else if (!$('hint').hidden) hint(false); else if ($('win').hidden) openMenu(!!$('menu').hidden) })
