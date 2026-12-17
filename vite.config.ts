import { defineConfig } from 'vite'
import { lounge, validateLevel } from './src/levels/lounge.ts'

validateLevel(lounge)

export default defineConfig({ base: './' })
