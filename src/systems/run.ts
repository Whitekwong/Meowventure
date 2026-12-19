import { Checkout } from './checkout'
import { DogWatch } from './dogWatch'
import { Laundry } from './laundry'
import { lounge, type LevelDefinition, type Point } from '../levels/lounge'
import { Prank } from './prank'

export class RunState {
  checkpoint: Point
  collectedIds = new Set<string>()
  prank: Prank | Laundry | DogWatch | Checkout

  constructor(readonly level: LevelDefinition = lounge) {
    this.checkpoint = level.spawn
    this.prank = level.id === 'store' ? new Checkout(level) :
      level.id === 'garden' ? new DogWatch(level) :
      level.id === 'balcony' ? new Laundry(level) : new Prank(level)
  }

  elapsedMs = 0
  falls = 0
  finished = false

  get prankDone() {
    return this.prank.phase === 'caught'
  }

  get stars() {
    if (!this.finished) return 0
    return 1 + Number(this.collectedIds.size === this.level.fish.length) + Number(this.prankDone)
  }

  finish(mode: 'adventure' | 'challenge' = 'adventure') {
    if (this.finished) return
    this.finished = true
    if (mode === 'challenge') return
    return saveResult(this.level.id, this.stars, Math.round(this.elapsedMs))
  }
}

export function clock(ms: number) {
  const seconds = Math.floor(Math.round(ms) / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

const key = 'meowventure.save.v1'
type BestResult = { bestStars: number; bestTimeMs: number }
type Records = Partial<Record<LevelDefinition['id'], BestResult>>
const memory: Records = {}

function records(): Records {
  const results: Records = {}
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    for (const id of ['lounge', 'kitchen', 'balcony', 'garden', 'store'] as const) {
      const best = saved?.[id]
      if (saved?.version === 1 && [1, 2, 3].includes(best?.bestStars) &&
          Number.isSafeInteger(best.bestTimeMs) && best.bestTimeMs > 0) results[id] = best
    }
  } catch { /* Invalid or unavailable storage. */ }
  return results
}

export function kitchenUnlocked() {
  return !!(memory.lounge || records().lounge)
}

export function balconyUnlocked() {
  return !!(memory.kitchen || records().kitchen)
}

export function gardenUnlocked() {
  return !!(memory.balcony || records().balcony)
}

export function storeUnlocked() {
  return !!(memory.garden || records().garden)
}

function saveResult(id: LevelDefinition['id'], stars: number, ms: number) {
  const saved = records()
  const best = {
    bestStars: Math.max(stars, saved[id]?.bestStars ?? 0, memory[id]?.bestStars ?? 0),
    bestTimeMs: Math.min(ms, saved[id]?.bestTimeMs ?? ms, memory[id]?.bestTimeMs ?? ms),
  }
  saved[id] = best
  memory[id] = best
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, ...saved }))
    delete memory[id]
  } catch { /* Keep this level in memory. */ }
  return best
}
