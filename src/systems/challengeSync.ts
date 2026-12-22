import { book } from './challengeBook'
import { route, randomId, syncEnabled, validTicket, type Ticket } from './tournament'

type Job = { action: 'open'; id: string; mode: Ticket['mode'] } | { action: 'reply'; result: Ticket }
type State = { token: string; after: number; pending: Job[]; unread: number }
const key = 'meowventure.sync.v3'

function load(): State | undefined {
  if (!syncEnabled) return
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved && /^[a-f0-9]{64}$/.test(saved.token) && Number.isSafeInteger(saved.after) &&
        saved.after >= 0 && Array.isArray(saved.pending)) {
      saved.unread = Number.isSafeInteger(saved.unread) && saved.unread > 0 ? saved.unread : 0
      saved.pending = saved.pending.filter((j: Job) => j?.action === 'open'
        ? typeof j.id === 'string' && /^[a-f0-9]{32}$/.test(j.id) && route(j.mode).length
        : j?.action === 'reply' && validTicket(j.result) && j.result.id.length === 32 && j.result.reply?.length === 32)
      return saved
    }
  } catch { /* Leave the game playable without storage. */ }
}

let state = load()
let active: Promise<void> | undefined
let message = ''
let persistent = true
const changes = new EventTarget()

function notify(text: string) {
  message = text
  changes.dispatchEvent(new Event('change'))
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    persistent = true
  } catch { persistent = false }
}

async function post(data: object) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 3500)
  try {
    const response = await fetch('/api/challenges', {
      method: 'POST', signal: controller.signal, redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state!.token },
      body: JSON.stringify(data),
    })
    if (response.status === 409 || response.status === 400 || response.status === 413) return null
    if (!response.ok) throw Error()
    return await response.json()
  } finally { clearTimeout(timeout) }
}

async function flush(s: State) {
  let rejected = false
  try {
    while (s.pending.length) {
      const job = s.pending[0]!
      const response = await post(job)
      if (response === null) rejected = true
      else if (job.action === 'open' ? !response.expires : !response.saved) throw Error()
      s.pending.shift()
      save()
    }
    let more = book.sent.some(t => t.id.length === 32)
    while (more) {
      const { items } = await post({ action: 'inbox', after: s.after })
      if (!Array.isArray(items) || items.length > 50) throw Error()
      for (const { seq, result } of items) {
        if (!Number.isSafeInteger(seq) || seq <= s.after || !validTicket(result)) throw Error()
        const before = book.history[0]
        book.receive(result)
        if (book.history[0] !== before) s.unread++
        if (!book.persistent) throw Error()
        s.after = seq
      }
      save()
      more = items.length === 50
    }
    if (!persistent || !book.persistent) notify('存储不可用，仅本页可同步，请保留回邀链接')
    else notify(rejected ? '部分挑战无法同步，可手动回邀' : '战绩已同步')
  } catch { notify('同步暂不可用，回首页重试或手动回邀') }
}

export function syncResults() {
  if (!state || active) return active
  const snapshot = state
  active = flush(snapshot).finally(() => { active = undefined })
  return active
}

function queue(job: Job) {
  state ??= { token: randomId(32), after: 0, pending: [], unread: 0 }
  const duplicate = state.pending.some(j => j.action === 'open' && job.action === 'open' && j.id === job.id)
  if (!duplicate) {
    state.pending.push(job)
    save()
  }
  notify('正在同步…')
  // A reply may arrive while the previous inbox request is in flight.
  if (active) void active.then(() => { if (state?.pending.includes(job)) void syncResults() })
  else void syncResults()
}

export function registerInvite(t: Ticket) {
  if (syncEnabled && t.id.length === 32) queue({ action: 'open', id: t.id, mode: t.mode })
}

export function returnResult(result: Ticket) {
  if (syncEnabled && result.reply?.length === 32) queue({ action: 'reply', result })
}

export function watchSync(render: (status: string, count: number) => void, signal: AbortSignal) {
  const update = () => render(message, state?.unread ?? 0)
  changes.addEventListener('change', update, { signal })
  update()
}

export function markRead() {
  if (!state?.unread) return
  state.unread = 0
  save()
  notify(message)
}
