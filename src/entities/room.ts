import type { Scene } from 'phaser'
import { lounge } from '../levels/lounge'
import { actions, viewport } from '../config/game'
import type { RunState } from '../systems/run'

const frames: Record<string, [number, number, number, number]> = {
  table: [0, 0, 340, 172], pillow: [350, 0, 202, 76], arm: [566, 0, 174, 114],
  books: [350, 90, 188, 88], shelf: [296, 192, 198, 172], cart: [0, 192, 286, 256],
  robot: [752, 0, 128, 54], cup: [895, 0, 72, 56], fish: [750, 68, 76, 60],
  dinner: [846, 66, 108, 94], rug: [520, 195, 352, 64], water: [520, 275, 144, 52],
}

export function drawRoom(scene: Scene) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const texture = scene.textures.get('props')
  for (const [name, frame] of Object.entries(frames)) {
    if (!texture.has(name)) texture.add(name, 0, ...frame)
  }
  const prop = (x: number, y: number, frame: string) => scene.add.image(x, y, 'props', frame)
  const { checkpoint, goal, robot, water } = lounge
  for (let i = 0; i < 2; i++) {
    scene.add.image(viewport.width * i, 0, 'lounge').setOrigin(0).setFlipX(i === 1)
      .setDisplaySize(viewport.width, viewport.height).setScrollFactor(0.5, 1)
  }
  for (const { art, x, y, width, height } of lounge.platforms) {
    if (!art) continue
    const bottom = art === 'sofa' ? y + 172 : y + height
    scene.add.ellipse(x + width / 2, bottom, width + 15, 18, 0x733b21, 0.24)
    const image = art === 'sofa' || art === 'stool' ? scene.add.image(x, y, art) : prop(x, y, art)
    image.setOrigin(0).setDisplaySize(width, bottom - y)
  }
  prop(checkpoint.x, checkpoint.y + 8, 'rug')
  const flag = scene.add.graphics().setPosition(checkpoint.x - 114, checkpoint.y)
  flag.lineStyle(6, 0x693d2b).lineBetween(0, 0, 0, -118)
  flag.fillStyle(0xffd451).fillCircle(0, -122, 7)
  flag.fillStyle(0xffedbc).fillTriangle(3, -114, 66, -93, 3, -72)
  const check = scene.add.graphics().setPosition(flag.x, flag.y)
  check.lineStyle(6, 0x25877e).lineBetween(11, -96, 19, -88).lineBetween(19, -88, 34, -102)
  const spill = water.x + water.width / 2
  prop(spill, water.y - 2, 'water')
  const warning = scene.add.graphics().setPosition(spill, water.y - 66)
  warning.fillStyle(0xc54446).lineStyle(4, 0xfff1d4)
  warning.fillTriangle(0, -28, -29, 22, 29, 22).strokeTriangle(0, -28, -29, 22, 29, 22)
  warning.lineStyle(5, 0xfff9db).lineBetween(0, -9, 0, 4).fillStyle(0xfff9db).fillCircle(0, 12, 3)

  const fish = lounge.fish.map(({ x, y, id }) => {
    const hidden = id === 'fish3'
    const icon = prop(x, y, 'fish').setScale(hidden ? 0.73 : 1)
    return { icon, id, y, hidden }
  })
  const glow = scene.add.graphics().setPosition(goal.x, goal.y - 50)
  for (let r = 98; r >= 60; r -= 6) glow.fillStyle(0xffeb65, 0.11).fillCircle(0, 0, r)
  for (let i = 0; i <= 8; i++) {
    const angle = i * Math.PI / 8
    glow.lineStyle(5, 0xfffee0).lineBetween(74 * Math.cos(angle), -74 * Math.sin(angle),
      94 * Math.cos(angle), -94 * Math.sin(angle))
  }
  prop(goal.x, goal.y - 45, 'dinner')
  scene.add.ellipse(robot.target + 34, robot.y, 128, 24, 0x683429, 0.3)
  prop(robot.target + 34, robot.y - 6, 'pillow').setScale(0.61, 0.27)
  const bot = prop(0, robot.y - 27, 'robot')
  const lamp = scene.add.circle(0, robot.y - 44, 7, 0xffffad).setStrokeStyle(2, 0x23796b)
  const light = scene.add.circle(0, robot.y - 45, 23, 0xfcff7c, 0.43)
  const cup = prop(0, 0, 'cup').setOrigin(0.4, 1)
  const visitor = scene.add.image(0, 0, 'cat', 'body').setTint(0xababbf).setScale(-0.84, 0.84)
  const camera = scene.cameras.main.setBounds(0, 0, lounge.worldBounds.width, viewport.height)

  return (run: RunState, x: number) => {
    const t = reduced ? 0 : run.elapsedMs / 280
    const scroll = Math.max(0, Math.min(x - viewport.width * 0.4, lounge.worldBounds.width - viewport.width))
    camera.setScroll(Math.round(scroll), 0)
    check.setVisible(run.checkpoint === checkpoint)
    for (const { icon, y, id, hidden } of fish) {
      icon.setVisible(!run.collectedIds.has(id))
      icon.y = y + Math.sin(t) * (hidden ? 2 : 6)
    }
    glow.setScale(1 + 0.055 * Math.sin(t))
    warning.y = water.y - 66 + 4 * Math.sin(t)
    const { prank } = run
    bot.x = lamp.x = light.x = prank.robotX
    light.setVisible(prank.lit)
    lamp.setFillStyle(prank.lit ? 0xffff80 : 0x3c716b)
    const pose = prank.pose
    cup.setPosition(pose.x, pose.y).setAngle(pose.angle)
    visitor.setVisible(run.falls >= actions.failLimit).setPosition(2180 + scroll / 2, 286)
  }
}
