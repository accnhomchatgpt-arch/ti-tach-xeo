import type { GameEvent, Role } from '@trio/game-core'
import { renderSong, SONGS, type SongId } from './music.ts'

/** Tiếng động suy ra từ hình đang hiện, không phải sự kiện của luật chơi. */
export type Cue = 'step' | 'climb' | 'push' | 'thud' | 'lift' | 'tick' | 'click' | 'join' | 'go'
export type Machine = 'door' | 'bridge' | 'mover' | 'plate' | 'lever' | 'eye' | 'mirror' | undefined
/** Gam ngũ cung, hợp với cả hai bản nhạc nên tiếng nhặt đồ nghe như một phần của bài. */
const SCALE = [784, 880, 988, 1175, 1319, 1568, 1760]

/** Các hiệu ứng, dựng trên bất kỳ AudioContext nào để kiểm thử được cả khi không phát ra loa. */
export class Synth {
  private noise: AudioBuffer
  private combo = { at: -9, n: 0 }
  constructor(private c: BaseAudioContext, private out: AudioNode) {
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  private shape(t: number, dur: number, vol: number) {
    const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur / 4)); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    g.connect(this.out); return g
  }
  private tone(from: number, to: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
    const t = this.c.currentTime + delay, o = this.c.createOscillator()
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur)
    o.connect(this.shape(t, dur, vol)); o.start(t); o.stop(t + dur)
  }
  private hiss(from: number, to: number, dur: number, vol: number, delay = 0, q = 1) {
    const t = this.c.currentTime + delay, s = this.c.createBufferSource(), f = this.c.createBiquadFilter()
    s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur)
    s.connect(f).connect(this.shape(t, dur, vol)); s.start(t, Math.random() * 0.4); s.stop(t + dur)
  }

  cue(k: Cue, vol = 1) {
    if (k === 'step') this.hiss(900 + Math.random() * 300, 380, 0.05, 0.16 * vol)
    if (k === 'climb') this.tone(230 + Math.random() * 40, 170, 0.06, 'triangle', 0.12 * vol)
    if (k === 'push') this.hiss(320, 240, 0.17, 0.3 * vol, 0, 2)
    if (k === 'thud') { this.tone(150, 55, 0.18, 'sine', 0.4 * vol); this.hiss(500, 200, 0.08, 0.2 * vol) }
    if (k === 'lift') { this.tone(95, 130, 0.3, 'triangle', 0.2 * vol); this.hiss(700, 500, 0.12, 0.1 * vol) }
    if (k === 'tick') this.tone(1100, 1000, 0.05, 'square', 0.06 * vol)
    if (k === 'click') this.tone(620, 760, 0.06, 'triangle', 0.14 * vol)
    if (k === 'join') { this.tone(523, 525, 0.12, 'triangle', 0.16 * vol); this.tone(784, 786, 0.2, 'triangle', 0.16 * vol, 0.1) }
    if (k === 'go') this.tone(660, 990, 0.2, 'triangle', 0.18 * vol)
  }

  event(e: GameEvent, vol = 1, machine?: Machine) {
    const base: Record<Role, number> = { fire: 300, water: 380, acid: 240 }
    switch (e.type) {
      case 'jump': { // tiếng bật lò xo, mỗi lần cao thấp hơi khác nhau
        const f = base[e.role] * (0.96 + Math.random() * 0.1)
        this.tone(f, f * 2.1, 0.13, 'triangle', 0.22 * vol); this.tone(f * 2, f * 3.2, 0.07, 'sine', 0.09 * vol, 0.03); this.hiss(600, 1500, 0.06, 0.06 * vol); break
      }
      case 'spring': this.tone(180, 900, 0.32, 'triangle', 0.24 * vol); this.tone(360, 1500, 0.24, 'sine', 0.12 * vol, 0.04); for (let i = 0; i < 4; i++) this.tone(700 - i * 90, 560 - i * 80, 0.05, 'sine', 0.08 * vol, 0.2 + i * 0.06); break
      case 'toss': this.hiss(400, 2400, 0.22, 0.22 * vol); this.tone(260, 1040, 0.26, 'triangle', 0.2 * vol); break
      case 'warp': this.tone(300, 1400, 0.3, 'sine', 0.2 * vol); this.tone(1400, 500, 0.3, 'triangle', 0.1 * vol, 0.12); break
      case 'stuck': this.hiss(500, 200, 0.25, 0.25 * vol); this.tone(300, 120, 0.25, 'triangle', 0.18 * vol); break
      case 'free': this.tone(400, 1100, 0.14, 'triangle', 0.2 * vol); break
      case 'bump': this.tone(160, 60, 0.18, 'square', 0.12 * vol); this.hiss(900, 300, 0.1, 0.2 * vol); break
      case 'break': this.hiss(900, 120, 0.6, 0.45); this.tone(110, 40, 0.4, 'square', 0.14); break
      case 'turn': this.tone(70, 130, 0.6, 'triangle', 0.22); this.hiss(300, 600, 0.6, 0.12); break
      case 'grip': this.tone(1300, 1500, 0.06, 'triangle', 0.14 * vol); this.hiss(2600, 1800, 0.05, 0.14 * vol); break
      case 'land': this.tone(130, 70, 0.09, 'sine', 0.2 * vol); this.hiss(700, 300, 0.05, 0.12 * vol); break
      case 'gem': { // nhặt liên tiếp thì tiếng cao dần
        const now = this.c.currentTime, n = this.combo.n = now - this.combo.at < 3 ? Math.min(this.combo.n + 1, 3) : 0; this.combo.at = now
        for (let i = 0; i < 4; i++) { const f = SCALE[n + i]!; this.tone(f, f * 1.005, 0.18, 'triangle', 0.17, i * 0.055); this.tone(f * 2, f * 2.01, 0.12, 'sine', 0.06, i * 0.055) }
        this.hiss(6000, 9000, 0.2, 0.07, 0.1); break
      }
      case 'sensor':
        if (machine === 'lever') { this.hiss(1400, 700, 0.05, 0.3); this.tone(180, 110, 0.07, 'square', 0.08); const n = e.on ? [523, 784, 1047] : [784, 523]; n.forEach((f, i) => this.tone(f, f * 1.01, 0.12, 'triangle', 0.16, 0.05 + i * 0.06)) }
        else { this.hiss(1800, 900, 0.03, 0.2); this.tone(e.on ? 392 : 523, e.on ? 587 : 330, 0.08, 'square', 0.07); if (e.on) this.tone(784, 790, 0.12, 'triangle', 0.13, 0.06) }
        break
      case 'signal':
        if (machine === 'door') {
          this.hiss(e.on ? 260 : 420, e.on ? 560 : 200, 0.35, 0.32, 0, 2); this.tone(e.on ? 90 : 140, e.on ? 170 : 70, 0.35, 'triangle', 0.22)
          if (e.on) [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f * 1.004, 0.2, 'triangle', 0.15, 0.12 + i * 0.07)); else this.tone(120, 60, 0.12, 'sine', 0.3, 0.28)
        } else if (machine === 'bridge') (e.on ? [523, 659, 784, 1047] : [784, 587, 494]).forEach((f, i) => { this.tone(f, f * 1.01, 0.18, 'sine', 0.15, i * 0.05); this.tone(f * 2, f * 2, 0.1, 'triangle', 0.04, i * 0.05) })
        else if (machine === 'mover') { this.tone(80, 160, 0.35, 'triangle', 0.24); this.hiss(700, 420, 0.15, 0.14); this.tone(392, 523, 0.12, 'triangle', 0.09, 0.08) }
        break
      case 'flag': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.16, 'triangle', 0.16, i * 0.09)); break
      case 'fog': this.hiss(300, 900, 0.7, 0.2); this.tone(220, 330, 0.5, 'sawtooth', 0.06); break
      case 'escape': [660, 880, 660].forEach((f, i) => this.tone(f, f, 0.14, 'square', 0.08, i * 0.16)); break
      case 'death': // mỗi kiểu gặp nạn một tiếng: xèo lửa, bong bóng nước, sủi axít
        if (e.cause === 'fire') this.hiss(3200, 900, 0.5, 0.4)
        if (e.cause === 'water') [380, 520, 340, 460].forEach((f, i) => this.tone(f, f * 1.8, 0.1, 'sine', 0.2, i * 0.09))
        if (e.cause === 'laser') { this.hiss(5200, 2400, 0.25, 0.3); this.tone(1400, 180, 0.35, 'sawtooth', 0.12) }
        if (e.cause === 'acid') for (let i = 0; i < 6; i++) this.hiss(2000 + i * 350, 1200, 0.07, 0.3, i * 0.07, 4)
        break
      case 'phase':
        if (e.phase === 'PLAYER_DIED') this.tone(420, 90, 0.5, 'triangle', 0.24)
        if (e.phase === 'LEVEL_READY') { this.tone(330, 660, 0.18, 'triangle', 0.16); this.tone(495, 990, 0.2, 'sine', 0.1, 0.08) }
        if (e.phase === 'LEVEL_COMPLETE') { // kèn mừng: ta-ta-ta-TA, ta-TAAA, rồi lấp lánh
          for (const [f, at, d] of [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.3], [784, 0.66, 0.14], [1047, 0.8, 0.9]] as const) { this.tone(f, f * 1.002, d + 0.06, 'square', 0.07, at); this.tone(f, f * 1.002, d + 0.1, 'triangle', 0.17, at) }
          for (const f of [523, 659, 784]) this.tone(f, f * 1.002, 1, 'triangle', 0.09, 0.8)
          for (const t of [0.36, 0.8]) { this.tone(140, 50, 0.16, 'sine', 0.35, t); this.hiss(5000, 8000, 0.35, 0.12, t) }
          for (let i = 0; i < 7; i++) this.tone(SCALE[i]! * 2, SCALE[i]! * 2.01, 0.14, 'sine', 0.05, 0.95 + i * 0.07)
        }
    }
  }
}

/** Bộ âm thanh của game. AudioContext chỉ được tạo sau thao tác đầu tiên, theo quy định của trình duyệt. */
export class Sound {
  /** Từ 0 đến 1. */
  private volume = { sfx: 1, music: 1 }
  private ctx?: AudioContext
  private bus!: { sfx: GainNode; music: GainNode; tone: BiquadFilterNode }
  private synth?: Synth
  private songs = new Map<SongId, Promise<AudioBuffer>>()
  private wanted: SongId | null = null
  private playing: { id: SongId; src: AudioBufferSourceNode; gain: GainNode } | null = null
  private calm = false
  private hurry = false
  private last = new Map<Cue, number>()

  constructor() {
    for (const t of ['pointerup', 'touchend', 'click', 'keydown'] as const) addEventListener(t, () => this.wake())
    document.addEventListener('visibilitychange', () => { if (document.hidden) void this.ctx?.suspend().catch(() => {}); else this.wake(false) })
  }

  private wake(create = true) {
    if (!this.volume.sfx && !this.volume.music) return
    if (!this.ctx) { if (!create) return; this.build() }
    if (this.ctx!.state !== 'running') void this.ctx!.resume().catch(() => {})
  }
  private build() {
    const c = this.ctx = new AudioContext(), end = c.createDynamicsCompressor(), gain = (v: number) => { const g = c.createGain(); g.gain.value = v; return g }
    // Bộ nén ở cuối giữ cho nhiều tiếng cùng lúc không bị vỡ.
    end.threshold.value = -14; end.ratio.value = 8; end.connect(c.destination)
    const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = this.calm ? 700 : 16000
    this.bus = { sfx: gain(this.volume.sfx), music: gain(this.level()), tone }
    this.bus.sfx.connect(end); tone.connect(this.bus.music).connect(end)
    this.synth = new Synth(c, this.bus.sfx)
    this.sync()
  }
  private get on() { return !!this.volume.sfx && this.ctx?.state === 'running' }
  private level = () => this.volume.music * (this.calm ? 0.35 : 0.6)

  setVolume(sfx: number, music: number) {
    this.volume = { sfx, music }
    if (!this.ctx) return
    if (!sfx && !music) void this.ctx.suspend().catch(() => {}); else this.wake()
    this.bus.sfx.gain.setTargetAtTime(sfx, this.ctx.currentTime, 0.03); this.bus.music.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.05)
    this.sync()
  }

  /** Chọn bài. `calm`: nhỏ và ấm lại khi đang ở menu. `hurry`: nhanh hơn khi phải thoát ra. Gọi mỗi khung hình cũng được. */
  music(id: SongId, calm: boolean, hurry = false) {
    if (id === this.wanted && calm === this.calm && hurry === this.hurry) return
    this.wanted = id; this.calm = calm; this.hurry = hurry
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.bus.music.gain.setTargetAtTime(this.level(), t, 0.15); this.bus.tone.frequency.setTargetAtTime(calm ? 700 : 16000, t, 0.12)
    this.sync()
  }
  private sync() {
    const c = this.ctx, id = this.volume.music ? this.wanted : null
    if (!c) return
    this.playing?.src.playbackRate.setTargetAtTime(this.hurry ? 1.14 : 1, c.currentTime, 0.2)
    if (this.playing?.id === id || (!this.playing && !id)) return
    const old = this.playing; this.playing = null
    if (old) { old.gain.gain.setTargetAtTime(0, c.currentTime, 0.2); old.src.stop(c.currentTime + 1.2) }
    if (id) void this.song(id).then((buffer) => {
      if (this.playing || this.wanted !== id || !this.volume.music) return
      const src = c.createBufferSource(), gain = c.createGain()
      src.buffer = buffer; src.loop = true; src.playbackRate.value = this.hurry ? 1.14 : 1
      gain.gain.setValueAtTime(0, c.currentTime); gain.gain.linearRampToValueAtTime(1, c.currentTime + 0.8)
      src.connect(gain).connect(this.bus.tone); src.start(); this.playing = { id, src, gain }
    }).catch(() => { /* máy không dựng được nhạc thì chơi không nhạc */ })
  }
  private song(id: SongId) {
    let p = this.songs.get(id)
    if (!p) {
      // 24 kHz là đủ cho nhạc nền và chỉ tốn một nửa bộ nhớ.
      p = renderSong(SONGS[id], 24000).then(({ data, rate }) => { const b = this.ctx!.createBuffer(1, data.length, rate); b.copyToChannel(data, 0); return b })
      this.songs.set(id, p)
    }
    return p
  }

  event(e: GameEvent, vol = 1, machine?: Machine) { if (this.on) this.synth!.event(e, vol, machine) }
  cue(k: Cue, vol = 1) {
    if (!this.on) return
    // Hai nhân vật bước cùng lúc thì chỉ cần một tiếng.
    const now = this.ctx!.currentTime
    if (now - (this.last.get(k) ?? -1) < (k === 'push' ? 0.15 : 0.045)) return
    this.last.set(k, now); this.synth!.cue(k, vol)
  }
  /** Để kiểm thử và chẩn đoán. */
  get status() { return { state: this.ctx?.state ?? 'none', song: this.playing?.id ?? null, rate: this.playing?.src.playbackRate.value ?? 0, calm: this.calm } }
}
