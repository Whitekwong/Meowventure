import { balcony } from './src/levels/balcony.ts'
import { kitchen } from './src/levels/kitchen.ts'
import { defineConfig } from 'vite'
import { lounge, validateLevel } from './src/levels/lounge.ts'

validateLevel(lounge)
validateLevel(kitchen)
validateLevel(balcony)

export default defineConfig({ base: './' })
