import type { LevelDefinition, PlayableLevel } from './lounge'
import { clinic } from './clinic'
import { roof } from './roof'
import { market } from './market'
import { balcony } from './balcony'
import { garden } from './garden'
import { kitchen } from './kitchen'
import { lounge } from './lounge'
import { parcel } from './parcel'
import { suds } from './suds'
import { store } from './store'

export const levels = [lounge, kitchen, balcony, garden, store]
export const actTwo = [parcel, suds, clinic, market, roof]
export const adventures = [...levels, ...actTwo]

export function isChallengeLevel(id: PlayableLevel['id']): id is LevelDefinition['id'] {
  return levels.some(stage => stage.id === id)
}

export function levelMusic(id: PlayableLevel['id']) {
  switch (id) {
    case 'clinic': return 'kitchen'
    case 'roof': return 'balcony'
    case 'market': return 'store'
    case 'suds': return 'balcony'
    case 'parcel': return 'garden'
    case 'christmas': return 'ending'
    default: return id
  }
}
