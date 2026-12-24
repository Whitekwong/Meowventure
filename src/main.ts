import { christmas } from './levels/christmas'
import { adventures } from './levels'
import { bindFeedback } from './systems/feedback'
import { CANVAS, Game, Scale } from 'phaser'
import { gravity, physicsFps, viewport } from './config/game'
import { bindOrientation } from './orientation'
import { Home } from './scenes/Home'
import { Room } from './scenes/Room'
import './style.css'

const game = new Game({
  type: CANVAS,
  parent: 'stage',
  scale: { ...viewport, mode: Scale.NONE },
  backgroundColor: '#392d37',
  audio: { noAudio: true },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: gravity }, fixedStep: true, fps: physicsFps },
  },
  scene: [Home, new Room(christmas), ...adventures.map(level => new Room(level))],
})

bindOrientation(game)
bindFeedback()
