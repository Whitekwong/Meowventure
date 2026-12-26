import { achievements, actTwoBill, combineArchive, readArchive } from './archive'
import { actTwo, adventures, levels } from '../levels'
import type { AdventureLevel } from '../levels/lounge'

const key = 'meowventure.save.v1'
type LevelId = AdventureLevel['id']
type BestResult = { bestStars: number; bestTimeMs: number }
type Records = Partial<Record<LevelId, BestResult>>
const keepsakes = {
  lounge: '骑扫地机器人', kitchen: '面粉爪印地毯', balcony: '袜子吊床',
  garden: '小黄狗来做客', store: '无限罐头猫碗',
}
export const collar = '黄金小鱼干项圈'

// Best stars are also the entitlement for legacy saves. No separate unlock flags.
function souvenirs(records: Records) {
  const earned = levels.filter(({ id }) => records[id]?.bestStars === 3).map(({ id }) => keepsakes[id])
  if (earned.length === levels.length) earned.push(collar)
  return earned
}

let pending: Records = {}
let unsaved = readArchive()

function merge(a: BestResult, b: BestResult): BestResult {
  return {
    bestStars: Math.max(a.bestStars, b.bestStars),
    bestTimeMs: Math.min(a.bestTimeMs, b.bestTimeMs),
  }
}

function load() {
  const records = { ...pending }
  let archive = readArchive()
  let raw
  try {
    raw = localStorage.getItem(key)
  } catch {
    // Never replace an unreadable save with a partial snapshot.
    return { records, archive: unsaved, writable: false }
  }
  if (raw !== null) {
    try {
      const saved = JSON.parse(raw)
      if (saved?.version !== 1) return { records, archive: unsaved, writable: false }
      archive = readArchive(saved.archive)
      for (const { id } of adventures) {
        const best = saved[id]
        if (![1, 2, 3].includes(best?.bestStars) ||
            !Number.isSafeInteger(best.bestTimeMs) || best.bestTimeMs <= 0) continue
        const { bestStars, bestTimeMs } = best
        const local = pending[id]
        records[id] = local ? merge(local, best) : { bestStars, bestTimeMs }
      }
    } catch { /* A broken JSON file can be rebuilt on the next finish. */ }
  }
  archive = combineArchive(archive, unsaved)
  for (const { id } of adventures) {
    // Legacy three-star scores prove both goals, but cannot reconstruct the first card.
    if (records[id]?.bestStars === 3) {
      if (!archive.fish.includes(id)) archive.fish.push(id)
      if (!archive.pranks.includes(id)) archive.pranks.push(id)
    }
  }
  return { records, archive, writable: true }
}

export function hasUnsavedResults() {
  return Object.keys(pending).length > 0
}

export function career() {
  const { records, archive, writable } = load()
  const results = levels.flatMap(({ id }) => records[id] ?? [])
  return {
    records, archive,
    souvenirs: souvenirs(records),
    completed: results.length,
    stars: results.reduce((sum, record) => sum + record.bestStars, 0),
    persistent: writable && !hasUnsavedResults(),
    unlocked(id: LevelId) {
      if (records[id] && actTwo.some(stage => stage.id === id)) return true
      const index = adventures.findIndex(level => level.id === id)
      return index === 0 || (index > 0 && !!records[adventures[index - 1]!.id])
    },
  }
}

export function saveResult(id: LevelId, bestStars: number, bestTimeMs: number, entry = readArchive()) {
  const { records, archive, writable } = load()
  const current = { bestStars, bestTimeMs }
  const previous = records[id]
  const best = previous ? merge(current, previous) : current
  const before = souvenirs(records)
  records[id] = best
  const unlocked = souvenirs(records).filter(item => !before.includes(item))
  pending[id] = best
  const updated = combineArchive(archive, entry)
  const discoveries: string[] = []
  if (entry.cards[id] && !archive.cards[id]) discoveries.push('新档案「' + entry.cards[id].title + '」')
  if (entry.goldPaw && !archive.goldPaw) discoveries.push('金爪 · 未被扫描')
  if (entry.bubblePaw && !archive.bubblePaw) discoveries.push('金爪 · 连踩五泡')
  if (entry.clinicPaw && !archive.clinicPaw) discoveries.push('金爪 · 无声潜行')
  if (entry.roofPaw && !archive.roofPaw) discoveries.push('金爪 · 雨夜无伤')
  if (entry.marketPaw && !archive.marketPaw) discoveries.push('金爪 · 一次逃脱')
  if (entry.mint && !archive.mint) discoveries.push('发现猫薄荷仓')
  const earned = achievements.filter(a => !a.earned(archive) && a.earned(updated))
  if (earned.length) discoveries.push('成就解锁：' + earned.map(a => a.name).join('、'))
  unsaved = combineArchive(unsaved, entry)
  if (writable) {
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, ...records, archive: updated }))
      pending = {}
      unsaved = readArchive()
    } catch { /* Retry all pending levels on the next finish. */ }
  }
  const bill = id === 'roof' ? actTwoBill(updated) : undefined
  return { best, discoveries, rewards: { id, balance: updated.balance, unlocked, replay: !!previous, bill } }
}
