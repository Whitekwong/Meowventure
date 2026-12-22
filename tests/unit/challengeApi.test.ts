import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import type { D1Database } from '@cloudflare/workers-types'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { onRequestPost } from '../../functions/api/challenges'

const origin = 'https://game.example'
const id = '1'.repeat(32)
const invitation = { action: 'open', id, mode: 'lounge' }
const result = { id: '2'.repeat(32), reply: id, mode: 'lounge', scores: [{ stars: 3, ms: 12345, falls: 0 }] }
const inbox = { action: 'inbox', after: 0 }
let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
  db.exec(readFileSync('migrations/0001_challenges.sql', 'utf8'))
})
afterEach(() => {
  db.close()
  vi.useRealTimers()
})

// Exercise production SQL against a disposable database. Browser tests use real local D1.
const DB = {
  prepare(sql: string) {
    const stmt = db.prepare(sql)
    return {
      bind: (...args: SQLInputValue[]) => ({
        run: () => stmt.run(...args),
        first: () => stmt.get(...args),
        all: () => ({ results: stmt.all(...args) }),
      }),
    }
  },
  batch: (queries: { run(): void }[]) => queries.forEach(q => q.run()),
} as unknown as D1Database

function send(payload: object, user = 'a', source = origin) {
  const body = JSON.stringify(payload)
  const request = new Request(origin + '/api/challenges', {
    method: 'POST', body,
    headers: { Origin: source, 'Content-Length': String(Buffer.byteLength(body)), 'Content-Type': 'application/json',
      Authorization: 'Bearer ' + user.repeat(64) },
  })
  return onRequestPost({ request, env: { DB } })
}

it('拒绝跨站、缺少凭据、超长正文、跨关、自答和非法成绩', async () => {
  expect((await send(invitation, 'a', 'https://other.example')).status).toBe(403)
  expect((await send(invitation, '')).status).toBe(401)
  expect((await send({ ...invitation, text: 'x'.repeat(4096) })).status).toBe(413)
  expect((await send(invitation)).ok).toBe(true)
  expect((await send({ action: 'reply', result })).status).toBe(409)
  expect((await send({ action: 'reply', result: { ...result, mode: 'garden' } }, 'b')).status).toBe(409)
  expect((await send({ action: 'reply', result: { ...result, scores: [] } }, 'b')).status).toBe(400)
  expect((await send({ action: 'reply', result: { ...result, by: { name: '猫\n', cat: 'orange' } } }, 'b')).status).toBe(400)
  expect(await (await send(inbox)).json()).toEqual({ items: [] })
})

it('匿名完赛重复提交只收一份，不泄露给其他人，游标跳过已读', async () => {
  await send(invitation)
  expect((await send(invitation, 'b')).status).toBe(409)
  for (let i = 0; i < 2; i++) expect((await send({ action: 'reply', result }, 'b')).ok).toBe(true)
  const response = await send(inbox)
  expect(response.headers.get('cache-control')).toContain('no-store')
  expect(await response.json()).toEqual({ items: [{ seq: 1, result }] })
  expect(await (await send(inbox, 'b')).json()).toEqual({ items: [] })
  expect(await (await send({ ...inbox, after: 1 })).json()).toEqual({ items: [] })
})

it('重复分享不续期，七天后停止收发，下一次创建清理过期战报', async () => {
  vi.useFakeTimers()
  const created = await (await send(invitation)).json()
  await send({ action: 'reply', result }, 'b')
  vi.setSystemTime(Date.now() + 86400000)
  expect(await (await send(invitation)).json()).toEqual(created)
  vi.setSystemTime(Date.now() + 6 * 86400000)
  expect(await (await send(inbox)).json()).toEqual({ items: [] })
  expect((await send({ action: 'reply', result: { ...result, id: '3'.repeat(32) } }, 'b')).status).toBe(409)
  await send({ ...invitation, id: '4'.repeat(32) })
  expect(db.prepare('SELECT count(*) AS n FROM replies').get()).toEqual({ n: 0 })
})
