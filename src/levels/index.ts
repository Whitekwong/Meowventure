import { balcony } from './balcony'
import { garden } from './garden'
import { kitchen } from './kitchen'
import { lounge } from './lounge'
import { parcel } from './parcel'
import { suds } from './suds'
import { store } from './store'

export const levels = [lounge, kitchen, balcony, garden, store]
export const actTwo = [parcel, suds]
export const adventures = [...levels, ...actTwo]
