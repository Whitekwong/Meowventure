import { lounge } from '../levels/lounge'
import { Prank } from './prank'

export class RunState {
  checkpoint = lounge.spawn
  collectedIds = new Set<string>()
  prank = new Prank()
  elapsedMs = 0
  falls = 0
  finished = false

  get prankDone() {
    return this.prank.phase === 'caught'
  }

  get stars() {
    if (!this.finished) return 0
    return 1 + Number(this.collectedIds.size === lounge.fish.length) + Number(this.prankDone)
  }

  finish() {
    if (this.finished) return
    this.finished = true
    return saveResult(this.stars, Math.round(this.elapsedMs))
  }
}

export function clock(ms: number) {
  const seconds = Math.floor(Math.round(ms) / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

const key = 'meowventure.save.v1'
type BestResult = { bestStars: number; bestTimeMs: number }
let memory: BestResult | undefined

function saveResult(stars: number, ms: number) {
  let previous: BestResult | undefined
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    const best = saved?.lounge
    if (saved?.version === 1 && [1, 2, 3].includes(best?.bestStars) &&
        Number.isSafeInteger(best.bestTimeMs) && best.bestTimeMs > 0) {
      previous = best
    }
  } catch { /* Invalid or unavailable storage. */ }
  const best = {
    bestStars: Math.max(stars, previous?.bestStars ?? 0, memory?.bestStars ?? 0),
    bestTimeMs: Math.min(ms, previous?.bestTimeMs ?? ms, memory?.bestTimeMs ?? ms),
  }
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, lounge: best }))
    memory = undefined
  } catch { memory = best }
  return best
}
