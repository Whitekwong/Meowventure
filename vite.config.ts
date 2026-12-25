import { suds } from './src/levels/suds.ts'
import { parcel } from './src/levels/parcel.ts'
import { store } from './src/levels/store.ts'
import { garden } from './src/levels/garden.ts'
import { balcony } from './src/levels/balcony.ts'
import { kitchen } from './src/levels/kitchen.ts'
import { defineConfig } from 'vite'
import { lounge, validateLevel } from './src/levels/lounge.ts'

validateLevel(lounge)
validateLevel(kitchen)
validateLevel(balcony)
validateLevel(garden)
validateLevel(store)
validateLevel(parcel)
validateLevel(suds)

export default defineConfig({ base: './' })
