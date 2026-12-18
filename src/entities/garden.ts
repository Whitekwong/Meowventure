import { watch } from '../config/game'
import type { Scene } from 'phaser'
import type { GardenLevel } from '../levels/lounge'
import { DogWatch } from '../systems/dogWatch'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'

const frames: Record<string, [number, number, number, number]> = {
  open: [0, 0, 274, 130], closed: [280, 0, 274, 130], ball: [565, 4, 114, 86],
  paw: [705, 7, 80, 80], dog: [0, 144, 200, 148], tail: [206, 144, 64, 80],
  leg: [278, 144, 44, 48], stump: [334, 144, 212, 84], picnic: [330, 240, 270, 172],
}

const signals = {
  sleep: { color: 0x237e70, label: 'Z z' },
  warning: { color: 0xb55a17, label: '… !' },
  look: { color: 0xc54446, label: '!' },
}

export function drawGarden(scene: Scene, level: GardenLevel) {
  const texture = scene.textures.get('outdoors')
  for (const [name, frame] of Object.entries(frames)) {
    if (!texture.has(name)) texture.add(name, 0, ...frame)
  }
  const art = (x: number, y: number, frame: string) => scene.add.image(x, y, 'outdoors', frame)
  const ground = level.spawn.y
  const guards = level.guards.map((guard, index) => {
    const { x, y, left } = guard
    const width = index ? watch.trackWidth : 0
    const hill = scene.add.graphics().setPosition(x - width / 2, y)
    hill.fillStyle(0x77aa57).fillRoundedRect(-width / 2 - 157, -70, width + 314, 183, 86)
    hill.fillStyle(0xb3d965).fillEllipse(0, 0, width + 318, 182)
    hill.fillStyle(0xe2ed83).fillEllipse(0, -10, width + 300, 146)
    if (index) {
      hill.lineStyle(26, 0xf8d389).strokeEllipse(0, 0, width, watch.trackHeight)
      hill.lineStyle(4, 0xffefb5).strokeEllipse(0, 0, width, watch.trackHeight)
    }
    for (let i = -1; i <= 1; i++) {
      for (const side of [-1, 1]) {
        const dx = side * (width / 2 + 74 + 26 * i)
        hill.fillStyle(0x87b94e).fillTriangle(dx - 9, 20, dx, 39, dx + 12, 16)
        hill.fillStyle(0xfff4ba).fillCircle(dx, 18 + i * 5, 9)
        hill.fillStyle(0xffab43).fillCircle(dx, 18 + i * 5, 4)
      }
    }
    const cone = scene.add.graphics()
    const border = scene.add.graphics()
    for (const edge of [left, x]) {
      border.lineStyle(6, 0xfff8d9).lineBetween(edge, ground - 60, edge, ground + 5)
      border.fillStyle(0xc54446).fillTriangle(edge - 14, ground - 69, edge + 14, ground - 69, edge, ground - 48)
    }
    const boxes = guard.boxes.map(cx => {
      scene.add.ellipse(cx, ground, 248, 20, 0x704828, 0.32)
      return art(cx, ground + 4, 'open').setOrigin(0.5, 1)
    })
    const shadow = scene.add.ellipse(x, y, 202, 28, 0x394e35, 0.32)
    const tail = art(70, -56, 'tail').setOrigin(0.18, 0.8)
    const legs = [-30, 62, -11, 80].map(dx => art(dx, -46, 'leg').setOrigin(0.5, 0))
    const fur = art(-105, -160, 'dog').setOrigin(0)
    const eyes = scene.add.graphics()
    const size = index ? 1 : 0.82
    const dog = scene.add.container(x, y, [tail, ...legs, fur, eyes]).setScale(size)
    const meter = scene.add.graphics()
    const bubble = scene.add.text(x - 63, y - 202 * size, '', {
      font: 'bold 34px sans-serif', color: '#fff9df', padding: { x: 14, y: 3 },
    }).setOrigin(0.5)
    // Repeat the signal at each hiding place so it remains visible off camera.
    const signs = guard.boxes.map(cx => scene.add.text(cx, ground - 177, '', {
      font: 'bold 26px sans-serif', color: '#fff9df', padding: { x: 12, y: 3 },
    }).setOrigin(0.5))
    return { guard, boxes, shadow, dog, tail, legs, eyes, size, cone, bubble, meter, signs }
  })
  const { yarn } = level
  const ball = art(yarn.x, yarn.y - 38, 'ball').setOrigin(42 / 114, 0.5).setDepth(1)
  const paw = art(yarn.x, yarn.y - 143, 'paw').setScale(0.76)
  return ({ prank, elapsedMs }: RunState) => {
    if (!(prank instanceof DogWatch)) return
    const pose = prank.pose
    const beat = reduced ? 0 : Math.sin(elapsedMs / 94)
    paw.setVisible(prank.phase === 'ready')
    ball.setPosition(pose.ball.x, pose.ball.y - 38)
      .setAngle(reduced || prank.phase !== 'chasing' ? 0 : elapsedMs * 0.42)
    for (const { guard, boxes, shadow, dog, tail, legs, eyes, size, cone, bubble, meter, signs } of guards) {
      const { x, y, left } = guard
      const watching = prank.guarding(guard)
      const chasing = !watching && prank.phase === 'chasing'
      const nap = watching && prank.signal === 'sleep'
      const { color, label } = signals[prank.signal]
      dog.setPosition(watching ? x : pose.dog.x, watching ? y : pose.dog.y)
      shadow.setPosition(dog.x, dog.y).setScale(size)
      dog.setScale(!watching && pose.right ? -size : size, size * (nap ? 0.72 : 1))
      tail.angle = beat * (nap ? 2 : 15)
      legs.forEach((leg, i) => { leg.angle = chasing ? (i % 2 ? -1 : 1) * beat * 42 : 0 })
      eyes.clear().lineStyle(5, 0x492c28).fillStyle(0x492c28)
      for (const dx of [-71, -39]) {
        if (nap) eyes.lineBetween(dx - 6, -106, dx, -103).lineBetween(dx, -103, dx + 6, -106)
        else eyes.fillEllipse(dx, -107, 11, 17)
      }
      meter.clear()
      const badge = (cx: number, cy: number, fill: number) => {
        meter.fillStyle(0xfff6d4).fillRoundedRect(cx - 42, cy - 22, 84, 44, 22)
        meter.fillStyle(fill).fillRoundedRect(cx - 39, cy - 19, 78, 38, 19)
      }
      bubble.setVisible(!chasing).setText(watching ? label : '♥')
      if (!chasing) badge(bubble.x, bubble.y, watching ? color : 0xc54446)
      cone.clear()
      if (watching && !nap) {
        cone.fillStyle(color, prank.signal === 'look' ? 0.21 : 0.09)
        cone.fillTriangle(x - 65, y - 105 * size, left, ground, x, ground)
        cone.lineStyle(6, color).lineBetween(left, ground, x, ground)
      }
      boxes.forEach((box, i) => {
        const hidden = prank.hiddenAt === box.x
        box.setFrame(hidden ? 'closed' : 'open').setDepth(hidden ? 3 : 0)
        signs[i]!.setVisible(watching).setText(label)
        if (!watching) return
        badge(box.x, ground - 177, color)
        meter.fillStyle(0xfff6d4).fillRoundedRect(box.x - 82, ground - 154, 164, 16, 8)
        meter.fillStyle(color).fillRect(box.x - 77, ground - 150, 154 * prank.remaining, 8)
      })
    }
  }
}
