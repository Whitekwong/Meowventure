import { store } from './levels/store'
import { garden } from './levels/garden'
import { balcony } from './levels/balcony'
import { bindFeedback } from './systems/feedback'
import { CANVAS, Game, Scale } from 'phaser'
import { gravity, viewport } from './config/game'
import { bindOrientation } from './orientation'
import { Home } from './scenes/Home'
import { Room } from './scenes/Room'
import { lounge } from './levels/lounge'
import { kitchen } from './levels/kitchen'
import './style.css'

const game = new Game({
  type: CANVAS,
  parent: 'stage',
  scale: { ...viewport, mode: Scale.NONE },
  backgroundColor: '#392d37',
  audio: { noAudio: true },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: gravity }, fixedStep: true, fps: 60 },
  },
  scene: [Home, new Room(lounge), new Room(kitchen), new Room(balcony), new Room(garden), new Room(store)],
})

bindOrientation(game)
bindFeedback()
