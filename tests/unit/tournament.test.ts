import { compare } from '../../src/systems/challenge'
import { afterEach, expect, it, vi } from 'vitest'
import { createBook } from '../../src/systems/challengeBook'
import { advance, inviteLink, newRace, readInvite, ticket, total, validRace } from '../../src/systems/tournament'

const by = { cat: 'british', name: '奶糖 🐱&+' } as const
const stage = { stars: 2, ms: 34001, falls: 2 }
const scores = Array(5).fill(stage)
const link = 'https://example.com/game/?name=old#other'
afterEach(() => vi.unstubAllGlobals())

it('交锋从 V2 历史补算，超过 50 场和重复回邀不丢不重，匿名不合并', () => {
  const friend = { cat: 'orange', name: '布丁' } as const
  const mine = ticket('lounge', by, [stage])
  const first = ticket('lounge', friend, [stage], mine.id)
  let saved = JSON.stringify({ history: [{ mine, friend: first, date: 1 }], sent: [mine] })
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_: string, data: string) => { saved = data } })
  const book = createBook()
  for (let i = 0; i < 51; i++) book.receive(ticket('lounge', friend, [{ ...stage, stars: i < 30 ? 1 : 3 }], mine.id))
  const restored = createBook()
  restored.receive(first)
  restored.receive({ ...ticket('lounge', friend, [stage], mine.id), by: undefined })
  restored.record(ticket('all', by, scores), ticket('all', friend, scores))
  expect(restored.history).toHaveLength(50)
  expect(restored.duels).toEqual([{ mine: by, friend, wins: 30, losses: 21, draws: 2 }])
})

it('中途重试累计失败用时与失误，五关按总星和总耗时计算', () => {
  let race = newRace('all', by)
  race.spent = 22000
  race.falls = 1
  for (let i = 0; i < 5; i++) {
    expect(validRace(race)).toBe(true)
    race = advance(race, stage)
  }
  expect(validRace(race)).toBe(false)
  expect(total(race.done)).toEqual({ stars: 10, ms: 192005, falls: 11 })
  expect(compare(total(race.done), total(scores))).toBeLessThan(0)
  expect(compare(total(race.done), { stars: 9, ms: 123 })).toBeGreaterThan(0)
  expect(compare(total(race.done), total(race.done))).toBe(0)
})

it('回邀链接保留五关与回复编号，可移除名字、头像及原参数', () => {
  const t = ticket('all', by, scores, 'abcdabcd12345678')
  expect(readInvite(new URL(inviteLink(link, t, false)).searchParams)).toEqual(t)
  const anonymous = new URL(inviteLink(link, t, true))
  expect([...anonymous.searchParams.keys()]).toEqual(['challenge'])
  expect(anonymous.pathname).toBe('/game/')
  expect(anonymous.hash).toBe('')
  expect(readInvite(anonymous.searchParams)).toEqual({ ...t, by: undefined })
})

it.each(['all.1111111111111111..1-123-0', 'store.1111111111111111..1-0-0', 'lounge.bad..2-456-0',
  'lounge.1111111111111111..2-456-0&cat=dog&name=x', 'kitchen.1111111111111111..3-123-0&name=a'])(
  '拒绝异常战书 %s', raw => {
    expect(readInvite(new URLSearchParams('challenge=v2.' + raw))).toBeUndefined()
  })

it('刷新恢复进度，回邀仅记一次，不同模式不能互记', () => {
  let saved = ''
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_: string, data: string) => { saved = data } })
  const a = createBook()
  const mine = ticket('all', by, scores)
  const race = advance(newRace('all', by, mine), stage)
  a.checkpoint(race)
  a.remember(mine)
  const b = createBook()
  expect(b.resume).toEqual(race)
  expect(b.receive(ticket('lounge', by, [stage], mine.id))).toBeUndefined()
  const reply = ticket('all', by, scores.map(s => ({ ...s, ms: 60000 })), mine.id)
  expect(b.receive(reply)).toEqual(mine)
  b.receive(reply)
  expect(createBook().history).toHaveLength(1)
  expect(b.wins).toBe(1)
  b.checkpoint()
  expect(createBook().resume).toBeUndefined()
})

it('损坏存档不阻塞，禁止存储时仅保留本页最近 50 场', () => {
  vi.stubGlobal('localStorage', { getItem: () => '{"resume":{"mode":"all"},"history":[null]}', setItem: () => { throw Error() } })
  const book = createBook()
  expect(book.resume).toBeUndefined()
  expect(book.history).toEqual([])
  for (let i = 0; i < 51; i++) book.record(ticket('all', by, scores), ticket('all', by, scores))
  expect(book.history).toHaveLength(50)
  expect(book.persistent).toBe(false)
})
