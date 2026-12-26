import { Clinic } from './clinic'
import { Rooftop } from './roof'
import { Market } from './market'
import { WashCycle } from './suds'
import { Dispatch } from './dispatch'
import { Bells } from './bells'
import { cats } from '../config/cats'
import { archiveRun } from './archive'
import type { Identity } from './tournament'
import { saveResult } from './career'
import { Checkout } from './checkout'
import { DogWatch } from './dogWatch'
import { Laundry } from './laundry'
import { lounge, type PlayableLevel, type Point } from '../levels/lounge'
import { Prank } from './prank'

export class RunState {
  checkpoint: Point
  collectedIds = new Set<string>()
  prank: Rooftop | Clinic | Market | WashCycle | Dispatch | Bells | Prank | Laundry | DogWatch | Checkout

  constructor(readonly level: PlayableLevel = lounge) {
    this.checkpoint = level.spawn
    this.prank = level.id === 'clinic' ? new Clinic(level) :
      level.id === 'roof' ? new Rooftop(level) :
      level.id === 'market' ? new Market(level) :
      level.id === 'suds' ? new WashCycle(level) :
      level.id === 'parcel' ? new Dispatch(level) :
      level.id === 'christmas' ? new Bells(level) :
      level.id === 'store' ? new Checkout(level) :
      level.id === 'garden' ? new DogWatch(level) :
      level.id === 'balcony' ? new Laundry(level) : new Prank(level)
  }

  elapsedMs = 0
  falls = 0
  flatTicks = 0
  cups = 0
  discoveries: string[] = []
  rewards?: ReturnType<typeof saveResult>['rewards']
  finished = false

  get prankDone() {
    return this.prank.phase === 'caught'
  }

  get stars() {
    if (!this.finished) return 0
    return 1 + Number(this.collectedIds.size === this.level.fish.length) + Number(this.prankDone)
  }

  swat(feet: Point, facing: number) {
    const hit = this.prank.swat(feet, facing)
    if (hit && this.level.id === 'lounge') this.cups++
    return hit
  }

  finish(mode: 'adventure' | 'challenge' = 'adventure', by: Identity = { cat: cats[0].id, name: cats[0].label }) {
    if (this.finished) return
    this.finished = true
    if (mode === 'challenge' || this.level.id === 'christmas') return
    const { best, discoveries, rewards } = saveResult(this.level.id, this.stars, Math.round(this.elapsedMs), archiveRun(this, by))
    this.rewards = rewards
    this.discoveries = discoveries
    return best
  }
}

export function clock(ms: number) {
  const seconds = Math.floor(Math.round(ms) / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}
