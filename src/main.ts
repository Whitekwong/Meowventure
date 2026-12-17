import { CANVAS, Game, Scale } from 'phaser'
import { gravity, viewport } from './config/game'
import { Home } from './scenes/Home'
import { Lounge } from './scenes/Lounge'
import './style.css'

new Game({
  type: CANVAS,
  parent: 'stage',
  scale: { ...viewport, mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
  backgroundColor: '#392d37',
  audio: { noAudio: true },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: gravity }, fixedStep: true, fps: 60 },
  },
  scene: [Home, Lounge],
})
