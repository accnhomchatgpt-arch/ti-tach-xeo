import type { LevelId } from '@trio/levels'
import { CAMPAIGN, current, finish, isOpen, tidy, type Done } from '@trio/levels/progress.ts'
import type { Progress } from '@trio/protocol'

const SOLO = 'trio.progress', PASS = 'trio.pass'
const read = (k: string) => { try { return (JSON.parse(localStorage.getItem(k) ?? 'null') ?? {}) as Record<string, unknown> } catch { return {} } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* máy chặn lưu trữ: vẫn nhớ tới khi đóng trang */ } }

// Giữ một bản trong bộ nhớ, phòng khi trình duyệt không cho lưu.
let solo = tidy(read(SOLO).done), team: Progress = { pass: '', done: [] }
const stored = () => { const p = read(PASS); if (typeof p.pass === 'string' && p.pass) team = { pass: p.pass, done: tidy(p.done) }; return team }

/** Tiến trình chơi cùng bạn: chỉ server ghi được, máy này chỉ cất giữ. */
export const teamPass = () => stored().pass
export const teamDone = (): Done => stored().done
export function keepTeam(p: Progress) { team = p; write(PASS, p) }

/** Chơi một mình: tính cả những màn đã qua cùng bạn. Chiều ngược lại thì không, vì server không thấy ván chơi một mình. */
export const soloDone = (): Done => tidy([...solo, ...tidy(read(SOLO).done), ...stored().done])
export function finishSolo(id: LevelId) { solo = finish(soloDone(), id); write(SOLO, { done: solo }) }

/** Mã ngẫu nhiên của trình duyệt này. Chỉ dùng để phòng nhận ra người từng bị mời ra, không gắn với danh tính nào. */
export function browserId(): string {
  try { const old = localStorage.getItem('trio.who'); if (old) return old; const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('trio.who', id); return id } catch { return '' }
}

export const progressText = (done: Done) => `Đã hoàn thành ${done.length}/${CAMPAIGN.length} màn`

const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="currentColor"/></svg>'

export interface CardOptions { ids: readonly LevelId[]; done: Done; open: (id: LevelId) => boolean; picked: LevelId; name: (id: LevelId) => string; thumb: (id: LevelId) => HTMLCanvasElement; /** Người xem không được chọn. */ frozen?: boolean; go: string; pick(id: LevelId): void }
/** Ảnh nhỏ chỉ được vẽ khi thẻ cuộn tới gần khung nhìn: hàng chục màn mà vẽ hết một lượt thì điện thoại yếu bị khựng. */
const lazy = new WeakMap<Element, () => void>()
const watch = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { watch!.unobserve(e.target); lazy.get(e.target)?.(); lazy.delete(e.target) } }, { rootMargin: '150px' })

/** Thẻ của từng màn: đã xong có dấu tích, đang tới lượt có nút bắt đầu, chưa mở có ổ khóa. Dùng chung cho chơi một mình và phòng chơi. */
export function levelCards(o: CardOptions): HTMLButtonElement[] {
  const turn = current(o.done)
  return o.ids.map((id) => {
    const b = document.createElement('button'), art = document.createElement('span'), name = document.createElement('span')
    const done = o.done.includes(id), state = done ? 'done' : !o.open(id) ? 'locked' : id === turn ? 'now' : 'open'
    b.className = 'level'; b.dataset.level = id; b.dataset.state = state; art.className = 'art'; name.textContent = o.name(id)
    if (state !== 'locked') { const show = () => art.prepend(o.thumb(id)); if (watch) { lazy.set(art, show); watch.observe(art) } else show() }
    if (done || state === 'locked') art.insertAdjacentHTML('beforeend', `<i class="${done ? 'tick' : 'lock'}">${done ? TICK : LOCK}</i>`)
    if (state === 'now') { const go = document.createElement('em'); go.textContent = o.go; art.append(go) }
    b.append(art, name); b.disabled = !!o.frozen || state === 'locked'; b.setAttribute('aria-pressed', String(id === o.picked))
    b.setAttribute('aria-label', `${o.name(id)}, ${{ done: 'đã hoàn thành', now: 'đang tới lượt', open: 'đã mở', locked: 'chưa mở khóa' }[state]}`)
    b.onclick = () => o.pick(id)
    return b
  })
}
export { CAMPAIGN, current, isOpen }
