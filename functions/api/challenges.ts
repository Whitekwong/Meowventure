import type { D1Database } from '@cloudflare/workers-types'
import { levels } from '../../src/levels'
import { validTicket, type Ticket } from '../../src/systems/tournament'

const week = 7 * 86400
const idPattern = /^[a-f0-9]{32}$/
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function onRequestPost({ request, env }: { request: Request; env: { DB?: D1Database } }) {
  const db = env.DB
  if (!db) return json({}, 503)
  if (request.headers.get('Origin') !== new URL(request.url).origin ||
      request.headers.get('Content-Type') !== 'application/json') return json({}, 403)
  const token = request.headers.get('Authorization')
  if (!token || !/^Bearer [a-f0-9]{64}$/.test(token)) return json({}, 401)
  const size = Number(request.headers.get('Content-Length'))
  if (!size || size > 4096) return json({}, 413)
  const body = await request.json().catch(() => null)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  const owner = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
  const now = Math.floor(Date.now() / 1000)

  if (body?.action === 'open') {
    const { id, mode } = body
    if (typeof id !== 'string' || !idPattern.test(id) ||
        !(mode === 'all' || levels.some(l => l.id === mode))) return json({}, 400)
    // A repeated share must neither change the recipient nor extend the window.
    await db.batch([
      db.prepare('DELETE FROM invitations WHERE id IN (SELECT id FROM invitations WHERE expires <= ? LIMIT 8)').bind(now),
      db.prepare(`INSERT OR IGNORE INTO invitations
        SELECT ?, ?, ?, ? WHERE (SELECT count(*) FROM invitations WHERE owner = ? AND expires > ?) < 100`)
        .bind(id, owner, mode, now + week, owner, now),
    ])
    const found = await db.prepare('SELECT expires FROM invitations WHERE id = ? AND owner = ? AND mode = ? AND expires > ?')
      .bind(id, owner, mode, now).first()
    return found ? json(found) : json({}, 409)
  }

  if (body?.action === 'reply') {
    const result: Ticket = body.result
    if (!validTicket(result) || !idPattern.test(result.id) || !result.reply ||
        !idPattern.test(result.reply) || result.reply === result.id) return json({}, 400)
    const { id, mode, by, reply, scores } = result
    const payload = JSON.stringify({
      id, mode, reply, by: by && { cat: by.cat, name: by.name },
      scores: scores.map(({ stars, ms, falls }) => ({ stars, ms, falls })),
    })
    await db.prepare(`INSERT OR IGNORE INTO replies(invitation, result_id, payload)
      SELECT id, ?, ? FROM invitations WHERE id = ? AND mode = ? AND owner <> ? AND expires > ?
      AND (SELECT count(*) FROM replies WHERE invitation = ?) < 50`)
      .bind(id, payload, reply, mode, owner, now, reply).run()
    const saved = await db.prepare('SELECT 1 FROM replies WHERE invitation = ? AND result_id = ? AND payload = ?')
      .bind(reply, id, payload).first()
    return saved ? json({ saved: true }) : json({}, 409)
  }

  if (body?.action === 'inbox' && Number.isSafeInteger(body.after) && body.after >= 0) {
    const { results } = await db.prepare(`SELECT r.seq, r.payload FROM invitations i
      JOIN replies r ON r.invitation = i.id WHERE i.owner = ? AND i.expires > ? AND r.seq > ?
      ORDER BY r.seq LIMIT 50`).bind(owner, now, body.after).all<{ seq: number; payload: string }>()
    return json({ items: results.map(row => ({ seq: row.seq, result: JSON.parse(row.payload) })) })
  }
  return json({}, 400)
}
