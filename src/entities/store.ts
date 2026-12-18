import type { Scene } from 'phaser'
import type { Cat } from '../config/cats'
import { checkout, viewport } from '../config/game'
import type { StoreLevel } from '../levels/lounge'
import { Checkout } from '../systems/checkout'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'

const frames: Record<string, [number, number, number, number]> = {
  rack: [0, 0, 360, 168], crate: [370, 0, 196, 84], counter: [0, 180, 540, 84],
  register: [580, 0, 180, 150], glass: [0, 280, 80, 280],
  carton: [100, 280, 260, 196], bowl: [380, 280, 192, 92],
}

export function drawStore(scene: Scene, { door, register, water, platforms }: StoreLevel) {
  const texture = scene.textures.get('goods')
  for (const [name, frame] of Object.entries(frames)) {
    if (!texture.has(name)) texture.add(name, 0, ...frame)
  }

  // The crate covers the middle of a single flooded stretch.
  const crate = platforms.find(p => p.id === 'juice')!
  for (const [left, right] of [[water.x, crate.x], [crate.x + crate.width, water.x + water.width]] as const) {
    const center = (left + right) / 2
    scene.add.image(center, water.y - 2, 'props', 'water').setDisplaySize(right - left, 52)
    scene.add.image(center, water.y - 64, 'signs', 'warning').setScale(0.7)
  }

  const shutter = scene.add.image(door.x, door.y, 'goods', 'glass').setOrigin(0.5, 1)
  const frame = scene.add.graphics().setPosition(door.x, door.y)
  frame.fillStyle(0x473550).fillRoundedRect(-55, -624, 110, 364, 15)
  frame.fillStyle(0x618097).fillRoundedRect(-45, -605, 90, 329, 10)
  for (let y = -590; y < -320; y += 24) frame.fillStyle(0x465674).fillRoundedRect(-38, y, 76, 12, 5)
  frame.lineStyle(5, 0x50354a).fillStyle(0xffc775)
    .fillRoundedRect(-80, -319, 160, 70, 18).strokeRoundedRect(-80, -319, 160, 70, 18)
  frame.fillStyle(0x30304b).fillRoundedRect(-68, -307, 136, 46, 14)
  const light = scene.add.graphics().setPosition(door.x, door.y - 284)
  const sensor = scene.add.graphics().setPosition(door.x, door.y)
  for (const sign of [-1, 1]) {
    sensor.fillStyle(0xffef99, .2).fillTriangle(sign * 40, -95, sign * 40, 0, sign * checkout.sensorRange, 0)
    sensor.lineStyle(5, 0xffef99).lineBetween(sign * 40, -95, sign * checkout.sensorRange, 0)
  }

  const { x, y } = register
  const pad = x - checkout.buttonOffset
  const scanner = pad - checkout.tailOffset
  scene.add.image(x - 26, y, 'goods', 'register').setOrigin(0, 1)
  scene.add.rectangle(scanner, y - 4, checkout.padRadius * 2, 10, 0x24344c)
  const beam = scene.add.graphics().setPosition(scanner, y).setDepth(3)
  const display = scene.add.graphics().setPosition(x + 67, y - 108)
  const receipt = scene.add.graphics().setPosition(x + 67, y - 147)
  receipt.fillStyle(0xfff6d8).lineStyle(4, 0x573548)
    .fillRect(-34, -68, 68, 68).strokeRect(-34, -68, 68, 68)
  for (let i = -24; i <= 24; i += 6) receipt.lineStyle(i % 4 ? 4 : 2, 0x50354a).lineBetween(i, -30, i, -9)
  receipt.lineStyle(6, 0x25877e).lineBetween(-10, -48, -3, -40).lineBetween(-3, -40, 12, -57)

  return (run: RunState) => {
    const task = run.prank
    if (!(task instanceof Checkout)) return
    const lift = task.liftMs / checkout.openMs
    shutter.y = door.y - (reduced ? Number(task.open) : lift) * 280
    sensor.setVisible(!task.open)
    light.clear().fillStyle(task.open ? 0x60e7ac : 0xffb659)
    for (let i = 0; i < 5; i++) {
      light.fillRoundedRect(-57 + i * 24, -12, 18, 24 * (i <= lift * 5 ? 1 : .25), 4)
    }
    const progress = task.scanMs / checkout.scanMs
    beam.clear()
    if (task.phase === 'scanning') {
      const line = reduced ? -34 : -6 - 68 * progress
      beam.fillStyle(0xff7361, .25).fillRect(-66, -76, 132, 76)
      beam.lineStyle(5, 0xff5948).lineBetween(-66, line, 66, line)
      beam.lineStyle(2, 0xfff7ac).lineBetween(-66, line, 66, line)
    }
    display.clear().fillStyle(0x78ffbd)
    if (task.phase === 'ready') {
      display.fillCircle(-22, 0, 4).fillCircle(0, 0, 4).fillCircle(22, 0, 4)
    } else if (task.phase === 'scanning') {
      display.fillRect(-40, -9, 80 * progress, 18)
    } else {
      display.lineStyle(7, 0x78ffbd).lineBetween(-18, -2, -5, 12).lineBetween(-5, 12, 18, -12)
    }
    receipt.setVisible(run.prankDone)
  }
}

// A separate camera-free vignette keeps the completed run and physics frozen.
export function drawEnding(scene: Scene, cat: Cat) {
  const { width, height } = viewport
  const image = (x: number, y: number, key: string, frame?: string) => scene.add.image(x, y, key, frame)
  const carton = image(0, 54, 'goods', 'carton')
  const vignette = scene.add.container(width / 2, height / 2, [
    image(0, 0, 'lounge').setDisplaySize(width, height),
    scene.add.ellipse(0, 157, 844, 96, 0x622f30, .24),
    image(-313, 65, 'cat', cat.id + '-tail').setScale(2),
    image(-220, 70, 'cat', cat.id).setScale(2),
    ...[-257, -194, -235, -172].map(x => image(x, 70, 'cat', cat.id + '-paw').setScale(2)),
    image(0, 96, 'props', 'dinner').setScale(1.32),
    image(175, 107, 'goods', 'bowl'),
    carton,
  ]).setDepth(5).setScrollFactor(0).setVisible(false)
  return {
    show() {
      vignette.setVisible(true).setScale(reduced ? 1 : 2.2)
      carton.x = reduced ? 406 : 0
      if (!reduced) {
        scene.tweens.add({ targets: vignette, scale: 1, duration: 1300, ease: 'Sine.Out' })
        scene.tweens.add({ targets: carton, x: 406, delay: 460, duration: 900, ease: 'Sine.InOut' })
      }
    },
    hide() {
      scene.tweens.killTweensOf([vignette, carton])
      vignette.setVisible(false)
    },
  }
}
