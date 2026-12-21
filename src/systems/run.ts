import { cats } from '../config/cats'
import { archiveRun } from './archive'
import type { Identity } from './tournament'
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
  flatTicks = 0
  cups = 0
  discoveries: string[] = []
  finished = false

  get prankDone() {
    return this.prank.phase === 'caught'
  }

  get stars() {
    if (!this.finished) return 0
    return 1 + Number(this.collectedIds.size === this.level.fish.length) + Number(this.prankDone)
  }

  swat(feet: Point, facing: number) {
    if (this.prank.swat(feet, facing) && this.level.id === 'lounge') this.cups++
  }

  finish(mode: 'adventure' | 'challenge' = 'adventure', by: Identity = { cat: cats[0].id, name: cats[0].label }) {
    if (this.finished) return
    this.finished = true
    if (mode === 'challenge') return
    const { best, discoveries } = saveResult(this.level.id, this.stars, Math.round(this.elapsedMs), archiveRun(this, by))
    this.discoveries = discoveries
    return best
  }
}

export function clock(ms: number) {
  const seconds = Math.floor(Math.round(ms) / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}
