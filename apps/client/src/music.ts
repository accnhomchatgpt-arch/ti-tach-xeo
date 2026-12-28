/** Hai bản nhạc nguyên bản viết riêng cho game, ghi bằng tên nốt và tổng hợp ngay trên máy nên không cần tải file. */
export interface Song {
  bpm: number; chords: string[]
  /** Mỗi ô nhịp có 8 nốt móc đơn; dấu chấm là ngân hoặc nghỉ. */
  tune: string[]
  /** Âm sắc của giai điệu. */
  lead: 'mallet' | 'chip'
  /** Độ nhún: nốt lẻ tới muộn hơn chừng này phần của một móc đơn. */
  swing: number
  /** Những ô nhịp nghỉ trống, chỉ vỗ tay, để tai được nghỉ trước khi điệp khúc trở lại. */
  rest: number[]
}

export const SONGS = {
  // Đô trưởng, nhún nhảy: đoạn chính hai lần, đoạn cao trào, đoạn nghỉ rồi về đoạn chính.
  temple: {
    bpm: 148, lead: 'mallet', swing: 0.2, rest: [24, 25, 26, 27],
    chords: 'C Am F G C Am F G C Am F G C Am G C F G Em Am F G C G C Am F G C Am F G'.split(' '),
    tune: ['G4 . C5 E5 . C5 G5 .', 'E5 . C5 E5 . D5 C5 .', 'A4 . C5 F5 . C5 A5 .', 'G5 . F5 D5 . B4 D5 .', 'G4 . C5 E5 . C5 G5 .', 'A5 . G5 E5 . C5 E5 .', 'F5 . A5 G5 F5 . D5 .', 'G5 . G5 . G5 . . .',
      'G4 . C5 E5 . C5 G5 .', 'E5 . C5 E5 . D5 C5 .', 'A4 . C5 F5 . C5 A5 .', 'G5 . F5 D5 . B4 D5 .', 'G4 . C5 E5 . C5 G5 .', 'A5 . G5 E5 . C5 E5 .', 'D5 . G5 F5 D5 . B4 .', 'C5 . E5 . C5 . . .',
      'A5 A5 . F5 . A5 . C6', 'B5 . G5 . D5 . G5 .', 'G5 G5 . E5 . G5 . B5', 'A5 . E5 . C5 . E5 .', 'F5 . A5 . C6 . A5 .', 'D6 . B5 . G5 . B5 .', 'C6 . G5 . E5 . G5 .', 'G5 . A5 . B5 . . .',
      'E5 . . . G5 . . .', 'C5 . . . E5 . . .', 'A4 . C5 . F5 . A5 .', 'G5 . . D5 . . G5 .', 'G4 . C5 E5 . C5 G5 .', 'A5 . G5 E5 . C5 E5 .', 'F5 . A5 G5 F5 . D5 .', 'G5 . B4 . D5 . G5 .'],
  },
  // Son trưởng, kiểu máy trò chơi, tinh nghịch hơn một chút.
  lab: {
    bpm: 156, lead: 'chip', swing: 0, rest: [20, 21],
    chords: 'G G C D G Em C D G G C D G Em D G Em C G D Em C D D'.split(' '),
    tune: ['D5 . G5 . B5 G5 . D5', 'G5 . B5 . A5 G5 . .', 'E5 . G5 . C6 G5 . E5', 'D5 . F#5 . A5 . . .', 'D5 . G5 . B5 G5 . D5', 'G5 . B5 . E5 . G5 .', 'C6 . B5 A5 G5 . E5 .', 'F#5 . A5 . D5 . . .',
      'D5 . G5 . B5 G5 . D5', 'G5 . B5 . A5 G5 . .', 'E5 . G5 . C6 G5 . E5', 'D5 . F#5 . A5 . . .', 'D5 . G5 . B5 G5 . D5', 'G5 . B5 . E5 . G5 .', 'A5 . F#5 . D5 . F#5 .', 'G5 . D5 . G5 . . .',
      'B5 . B5 G5 . E5 . G5', 'C6 . G5 . E5 . G5 .', 'B5 . B5 G5 . D5 . G5', 'A5 . F#5 . D5 . F#5 .', 'E5 . G5 . B5 . G5 .', 'E5 . G5 . C6 . G5 .', 'D5 . F#5 . A5 . C6 .', 'D6 . . . A5 . . .'],
  },
} satisfies Record<string, Song>
export type SongId = keyof typeof SONGS

const SEMI: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }
const midi = (name: string, octave: number) => 12 * (octave + 1) + SEMI[name]!
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
export const noteHz = (n: string) => hz(midi(n.slice(0, -1), Number(n.slice(-1))))
/** Ba nốt của hợp âm và nốt gốc lặp lại ở quãng trên. */
export function chordNotes(chord: string, octave: number) {
  const minor = chord.endsWith('m'), root = midi(minor ? chord.slice(0, -1) : chord, octave)
  return [root, root + (minor ? 3 : 4), root + 7, root + 12]
}
/** Độ dài một vòng, tính bằng giây. */
export const songSeconds = (s: Song) => (s.chords.length * 4 * 60) / s.bpm

type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth'
/** Một chu kỳ sóng đã lọc bớt âm cao, nên không chói và không bị méo ở tần số lấy mẫu thấp. */
function table(type: Wave, f: number, cut: number, rate: number) {
  const n = 1024, t = new Float32Array(n + 1)
  for (let k = 1; k === 1 || (type !== 'sine' && k * f < Math.min(rate / 2, cut * 3)); k++) {
    if (k % 2 === 0 && type !== 'sawtooth') continue
    const a = (type === 'sine' ? 1 : type === 'triangle' ? (0.81 / (k * k)) * (k % 4 === 1 ? 1 : -1) : type === 'square' ? 1.27 / k : 0.64 / k) / Math.sqrt(1 + ((k * f) / cut) ** 4)
    for (let i = 0; i <= n; i++) t[i]! += a * Math.sin((2 * Math.PI * k * i) / n)
  }
  return t
}

/**
 * Dựng cả bài thành một đoạn âm thanh lặp được. Mỗi nốt của mỗi nhạc cụ chỉ tính một lần rồi ghép vào các chỗ cần,
 * phần ngân qua cuối bài được ghép vòng về đầu nên không có vết nối. Lúc chơi gần như không tốn CPU.
 */
export async function renderSong(song: Song, rate: number): Promise<{ data: Float32Array<ArrayBuffer>; rate: number }> {
  const half = 30 / song.bpm, size = Math.round(songSeconds(song) * rate), data = new Float32Array(size), made = new Map<string, Float32Array>()
  const put = (t: number, key: string, vol: number, make: () => Float32Array) => {
    let one = made.get(key); if (!one) made.set(key, one = make())
    let j = Math.round(t * rate) % size
    for (let i = 0; i < one.length; i++) { data[j]! += one[i]! * vol; if (++j === size) j = 0 }
  }
  /** Độ to của một nốt gảy: lên trong 4 ms rồi tắt dần tới hết. */
  const shape = (dur: number, f: (i: number) => number) => {
    const n = Math.round(dur * rate), up = 0.004 * rate, fall = Math.log(0.002) / n, r = new Float32Array(n)
    for (let i = 0; i < n; i++) r[i] = f(i) * Math.min(1, i / up) * Math.exp(fall * i) * Math.min(1, (n - i) / up)
    return r
  }
  const pluck = (f: number, t: number, vol: number, dur: number, type: Wave, cut = 9000) => put(t, `${type} ${f} ${dur} ${cut}`, vol, () => {
    const w = table(type, f, cut, rate), d = (f * 1024) / rate
    return shape(dur, (i) => { const x = (i * d) % 1024, a = x | 0; return w[a]! + (w[a + 1]! - w[a]!) * (x - a) })
  })
  const kick = (t: number) => put(t, 'kick', 0.5, () => { let x = 0; return shape(0.18, (i) => { x += (45 + 110 * Math.exp(-i / (0.03 * rate))) / rate; return Math.sin(2 * Math.PI * x) }) })
  /** Tiếng ồn ngắn làm tiếng vỗ tay và trống lắc: lọc bằng hiệu của các mẫu liền nhau. */
  const hit = (t: number, vol: number, dur: number, kind: 'clap' | 'hat') => put(t, `${kind} ${dur}`, vol, () => {
    let seed = 7, a = 0, b = 0
    return shape(dur, () => { seed = (seed * 16807) % 2147483647; const x = seed / 1073741823.5 - 1; if (kind === 'hat') { const y = (x - 2 * a + b) / 3; b = a; a = x; return y } a += (x - a) * 0.5; b += (a - b) * 0.18; return (a - b) * 2 })
  })

  let rested = performance.now()
  for (const [bar, chord] of song.chords.entries()) {
    // Nhường cho game vẽ hình khi máy chậm.
    if (performance.now() - rested > 8) { await new Promise((r) => setTimeout(r)); rested = performance.now() }
    const mid = chordNotes(chord, 4), low = chordNotes(chord, 2), rest = song.rest.includes(bar), last = bar % 8 === 7
    const at = (i: number) => (bar * 8 + i + (i % 2 ? song.swing : 0)) * half
    // Bass nhún: gốc, quãng năm, và một nốt lấy đà sang ô sau.
    for (const [i, k] of rest ? [[0, 0], [4, 2]] as const : [[0, 0], [3, 0], [4, 2], [7, 3]] as const) { pluck(hz(low[k]!), at(i), 0.3, 0.32, 'triangle', 2400); pluck(hz(low[k]! + 12), at(i), 0.08, 0.14, 'square', 2000) }
    // Đàn gảy vào phách yếu, tạo cảm giác nhảy nhót.
    for (const i of [1, 3, 5, 7]) for (const m of mid.slice(0, 3)) pluck(hz(m), at(i), i === 3 || i === 7 ? 0.1 : 0.08, 0.13, 'sawtooth', 2400)
    // Trống
    if (!rest) for (const i of last ? [0, 4, 6] : [0, 4]) kick(at(i))
    for (const i of last ? [2, 6, 7] : [2, 6]) hit(at(i), 0.45, 0.13, 'clap')
    if (!rest) for (let i = 0; i < 8; i++) hit(at(i), i % 2 ? 0.16 : 0.08, i % 2 ? 0.05 : 0.03, 'hat')
    const cells = song.tune[bar]!.split(' ')
    for (const [i, n] of cells.entries()) {
      if (n === '.') continue
      let len = 1; while (cells[i + len] === '.') len++
      const f = noteHz(n), t = at(i)
      if (song.lead === 'mallet') { pluck(f, t, 0.3, 0.5, 'sine'); pluck(f, t, 0.1, 0.22, 'triangle', 4200); pluck(f * 4, t, 0.05, 0.08, 'sine'); if (rest || (bar >= 16 && bar < 24)) pluck(f * 2, t, 0.07, 0.3, 'sine') }
      else { pluck(f, t, 0.13, Math.min(len, 3) * half * 1.3, 'square', 3000); pluck(f, t, 0.14, 0.3, 'triangle', 4200) }
    }
  }
  // Đưa về cùng độ to cho mọi bài, đỉnh cao thì nén êm chứ không để vỡ tiếng.
  let sum = 0; for (let i = 0; i < size; i++) sum += data[i]! ** 2
  const gain = 0.1 / Math.sqrt(sum / size)
  for (let i = 0; i < size; i++) data[i] = Math.tanh(data[i]! * gain * 1.25) * 0.8
  return { data, rate }
}
