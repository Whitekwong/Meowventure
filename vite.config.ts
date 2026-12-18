import { kitchen } from './src/levels/kitchen.ts'
import { defineConfig } from 'vite'
import { lounge, validateLevel } from './src/levels/lounge.ts'

validateLevel(lounge)
validateLevel(kitchen)

export default defineConfig({ base: './' })
