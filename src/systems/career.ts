import { levels } from '../levels'
import type { LevelDefinition } from '../levels/lounge'

const key = 'meowventure.save.v1'
type LevelId = LevelDefinition['id']
type BestResult = { bestStars: number; bestTimeMs: number }
type Records = Partial<Record<LevelId, BestResult>>
let pending: Records = {}

function merge(a: BestResult, b: BestResult): BestResult {
  return {
    bestStars: Math.max(a.bestStars, b.bestStars),
    bestTimeMs: Math.min(a.bestTimeMs, b.bestTimeMs),
  }
}

function load() {
  const records = { ...pending }
  let raw
  try {
    raw = localStorage.getItem(key)
  } catch {
    // Never replace an unreadable save with a partial snapshot.
    return { records, writable: false }
  }
  if (raw !== null) {
    try {
      const saved = JSON.parse(raw)
      if (saved?.version !== 1) return { records, writable: false }
      for (const { id } of levels) {
        const best = saved[id]
        if (![1, 2, 3].includes(best?.bestStars) ||
            !Number.isSafeInteger(best.bestTimeMs) || best.bestTimeMs <= 0) continue
        const { bestStars, bestTimeMs } = best
        const local = pending[id]
        records[id] = local ? merge(local, best) : { bestStars, bestTimeMs }
      }
    } catch { /* A broken JSON file can be rebuilt on the next finish. */ }
  }
  return { records, writable: true }
}

export function hasUnsavedResults() {
  return Object.keys(pending).length > 0
}

export function career() {
  const { records, writable } = load()
  const results = Object.values(records)
  return {
    records,
    completed: results.length,
    stars: results.reduce((sum, record) => sum + record.bestStars, 0),
    persistent: writable && !hasUnsavedResults(),
    unlocked(id: LevelId) {
      const index = levels.findIndex(level => level.id === id)
      return index === 0 || (index > 0 && !!records[levels[index - 1]!.id])
    },
  }
}

export function saveResult(id: LevelId, bestStars: number, bestTimeMs: number) {
  const { records, writable } = load()
  const current = { bestStars, bestTimeMs }
  const previous = records[id]
  const best = previous ? merge(current, previous) : current
  records[id] = best
  pending[id] = best
  if (writable) {
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, ...records }))
      pending = {}
    } catch { /* Retry all pending levels on the next finish. */ }
  }
  return best
}
