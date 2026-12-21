import { saveResult } from './career'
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
