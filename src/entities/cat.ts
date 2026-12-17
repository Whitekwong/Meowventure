import type { Scene } from 'phaser'
import { catBody } from '../config/game'

export function createCat(scene: Scene) {
  const body = scene.physics.add.body(0, 0, catBody.width, catBody.height)
  // Keep the white socks anchored and leave the tail outside the collision box.
  const sprite = scene.add.image(0, 0, 'cat').setOrigin(0.56, 1)
  const shadow = scene.add.ellipse(0, 0, 92, 13, 0x673120, 0.28).setDepth(1)
  sprite.setDepth(2)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.tweens.add({
      targets: sprite, scaleY: 1.035, duration: 950, yoyo: true, repeat: -1, ease: 'Sine.inOut',
    })
  }
  return {
    body,
    render() {
      sprite.setPosition(body.center.x, body.bottom)
      shadow.setVisible(body.onFloor()).setPosition(body.center.x, body.bottom)
    },
  }
}
