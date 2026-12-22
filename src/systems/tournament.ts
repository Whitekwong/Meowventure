import { cats, type Cat } from '../config/cats'
import { levels } from '../levels'
import type { LevelDefinition } from '../levels/lounge'
import { nameCharacters } from './catProfile'
import { readChallenge, type Score } from './challenge'

export type Mode = LevelDefinition['id'] | 'all'
export type Identity = { cat: Cat['id']; name: string }
export type Stage = Score & { falls: number }
export type Ticket = {
  id: string
  mode: Mode
  scores: Stage[]
  by?: Identity
  reply?: string
}
export type Race = {
  mode: Mode
  by: Identity
  returnScore?: 'named' | 'anonymous'
  target?: Ticket
  done: Stage[]
  spent: number
  falls: number
}

export function route(mode: Mode) {
  return mode === 'all' ? levels : levels.filter(level => level.id === mode)
}

export function modeTitle(mode: Mode) {
  return mode === 'all' ? '五关全能赛' : route(mode)[0]!.chapter
}

export function total(scores: Stage[]) {
  return scores.reduce((sum, s) => ({
    stars: sum.stars + s.stars, ms: sum.ms + s.ms, falls: sum.falls + s.falls,
  }), { stars: 0, ms: 0, falls: 0 })
}

export function newRace(mode: Mode, by: Identity, target?: Ticket): Race {
  return { mode, by, target, done: [], spent: 0, falls: 0 }
}

export function advance(race: Race, score: Stage): Race {
  const stage = { stars: score.stars, ms: race.spent + score.ms, falls: race.falls + score.falls }
  return { ...race, done: [...race.done, stage], spent: 0, falls: 0 }
}

export function ticket(mode: Mode, by: Identity, scores: Stage[], reply?: string): Ticket {
  const id = randomId(syncEnabled ? 16 : 8)
  return { id, mode, by, scores, reply }
}

export const syncEnabled = import.meta.env?.VITE_CHALLENGE_SYNC === '1'

export function randomId(bytes: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, '0')).join('')
}

export function validIdentity(by: Identity) {
  return !!by && cats.some(cat => cat.id === by.cat) && typeof by.name === 'string' &&
    !!by.name.trim() && by.name.length <= 128 && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(by.name) &&
    nameCharacters(by.name).join('') === by.name
}

function validStage(s: Stage) {
  return !!s && [1, 2, 3].includes(s.stars) && Number.isSafeInteger(s.ms) && s.ms > 0 && s.ms < 1e15 &&
    Number.isSafeInteger(s.falls) && s.falls >= 0 && s.falls < 1e9
}

function validId(id: string) {
  return typeof id === 'string' && /^(?:[a-f0-9]{16}){1,2}$/.test(id)
}

export function validTicket(t: Ticket) {
  return !!t && (validId(t.id) || t.id === 'legacy') && (t.reply === undefined || validId(t.reply)) &&
    (t.by === undefined || validIdentity(t.by)) && Array.isArray(t.scores) && t.scores.length > 0 &&
    t.scores.length === route(t.mode).length && t.scores.every(validStage)
}

export function validRace(r: Race) {
  return !!r && r.mode === 'all' && validIdentity(r.by) && Array.isArray(r.done) &&
    (r.returnScore === undefined || r.returnScore === 'named' || r.returnScore === 'anonymous') &&
    r.done.length < levels.length && r.done.every(validStage) &&
    Number.isSafeInteger(r.spent) && r.spent >= 0 && r.spent < 1e15 &&
    Number.isSafeInteger(r.falls) && r.falls >= 0 && r.falls < 1e9 &&
    (r.target === undefined || (validTicket(r.target) && r.target.mode === r.mode))
}

export function inviteLink(page: string, t: Ticket, anonymous: boolean) {
  const url = new URL(page)
  url.search = ''
  url.hash = ''
  const scores = t.scores.map(s => [s.stars, s.ms, s.falls].join('-')).join('_')
  url.searchParams.set('challenge', [t.id.length === 32 ? 'v3' : 'v2', t.mode, t.id, t.reply ?? '', scores].join('.'))
  if (!anonymous && t.by) {
    url.searchParams.set('cat', t.by.cat)
    url.searchParams.set('name', t.by.name)
  }
  return url.href
}

export function readInvite(params: URLSearchParams): Ticket | undefined {
  const legacy = readChallenge(params)
  if (legacy) return { id: 'legacy', mode: legacy.level.id, scores: [{ stars: legacy.stars, ms: legacy.ms, falls: 0 }] }
  const values = params.getAll('challenge')
  if (values.length !== 1 || values[0]!.length > 256) return
  const [version, key, id, reply, raw, extra] = values[0]!.split('.')
  const mode = key === 'all' ? key : levels.find(l => l.id === key)?.id
  if (!mode || !id || !validId(id) || version !== (id.length === 32 ? 'v3' : 'v2') || !raw || extra !== undefined) return
  const scores: Stage[] = []
  for (const part of raw.split('_')) {
    const match = /^([123])-([1-9]\d{0,14})-(\d{1,9})$/.exec(part)
    if (!match) return
    scores.push({ stars: Number(match[1]), ms: Number(match[2]), falls: Number(match[3]) })
  }
  const result: Ticket = { id, mode, scores, reply: reply || undefined }
  if (params.has('cat') || params.has('name')) {
    const cat = cats.find(c => c.id === params.get('cat'))
    const name = params.get('name')
    if (!cat || !name || params.getAll('name').length !== 1 || params.getAll('cat').length !== 1) return
    result.by = { cat: cat.id, name }
  }
  return validTicket(result) ? result : undefined
}
