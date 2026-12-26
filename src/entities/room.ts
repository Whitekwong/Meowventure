import { chase } from '../levels/market'
import { drawRoof } from './roof'
import { Market } from '../systems/market'
import { drawStreet } from './street'
import { drawSuds } from './suds'
import { drawParcel } from './parcel'
import { drawChristmas } from './christmas'
import { drawStore } from './store'
import { drawGarden } from './garden'
import { reduced } from '../systems/feedback'
import type { Scene } from 'phaser'
import { drawBalcony } from './balcony'
import { drawKitchen } from './kitchen'
import { waterPhase } from '../systems/water'
import type { PlayableLevel, Point, RobotLevel } from '../levels/lounge'
import { viewport } from '../config/game'
import type { Cat } from '../config/cats'
import { pickVisitors, visitorCount } from '../systems/catMood'
import type { RunState } from '../systems/run'

export const frames = {
  table: [0, 0, 340, 172], pillow: [350, 0, 202, 76], arm: [566, 0, 174, 114],
  books: [350, 90, 188, 88], shelf: [296, 192, 198, 172], cart: [0, 192, 286, 256],
  robot: [752, 0, 128, 54], cup: [895, 0, 72, 56], fish: [750, 68, 76, 60],
  dinner: [846, 66, 108, 94], rug: [520, 195, 352, 64], water: [520, 275, 144, 52],
} satisfies Record<string, [number, number, number, number]>

export function drawRoom(scene: Scene, level: PlayableLevel, slides: Map<string, Point>, playerCat: Cat) {
  const texture = scene.textures.get('props')
  for (const [name, frame] of Object.entries(frames)) {
    if (!texture.has(name)) texture.add(name, 0, ...frame)
  }
  const prop = (x: number, y: number, frame: string) => scene.add.image(x, y, 'props', frame)
  const { checkpoint, goal, water } = level
  const balcony = level.id === 'balcony'
  if (level.id === 'roof' || level.id === 'suds' || level.id === 'clinic' || level.id === 'market') {
    for (let i = 0; i < Math.ceil((level.worldBounds.width + 1280) / 2560); i++) scene.add.image(i * 1280, 0, level.id).setOrigin(0).setDisplaySize(1281, 720).setScrollFactor(.5, 1)
  } else if (level.id === 'parcel') {
    for (let i = 0; i < 2; i++) scene.add.image(i * 2560, 0, 'parcel').setOrigin(0).setScrollFactor(.5, 1)
  } else if (balcony || level.id === 'christmas' || level.id === 'garden' || level.id === 'store') scene.add.image(0, 0, level.id).setOrigin(0).setScrollFactor(0.5, 1)
  else for (let i = 0; i < 2; i++) {
    scene.add.image(viewport.width * i, 0, level.id).setOrigin(0).setFlipX(i === 1)
      .setDisplaySize(viewport.width, viewport.height).setScrollFactor(0.5, 1)
  }
  const visitorIds = pickVisitors(playerCat.id)
  const visitorSpots = [{ x: 945, y: 228, bubble: '…' }, { x: 850, y: 238, bubble: '?' }] as const
  const visitors = visitorSpots.map((spot, i) => {
    const ledge = scene.add.graphics()
    ledge.fillStyle(0xfff1d4, 0.92).lineStyle(3, 0x593526)
    ledge.fillRoundedRect(-48, -10, 96, 20, 10).strokeRoundedRect(-48, -10, 96, 20, 10)
    const body = scene.add.image(0, -4, 'cat', visitorIds[i]).setOrigin(56 / 116, 1).setScale(-0.68, 0.68)
    const bubbleBg = scene.add.graphics()
    bubbleBg.fillStyle(0xfffdf2, 0.96).lineStyle(2.5, 0x593526)
    bubbleBg.fillRoundedRect(-18, -86, 36, 26, 12).strokeRoundedRect(-18, -86, 36, 26, 12)
    const bubble = scene.add.text(0, -73, spot.bubble, {
      font: 'bold 17px sans-serif', color: '#593526',
    }).setOrigin(0.5)
    const group = scene.add.container(spot.x, spot.y, [ledge, body, bubbleBg, bubble]).setScrollFactor(0).setVisible(false)
    return { group, body, baseX: spot.x, baseY: spot.y }
  })
  const roof = level.id === 'roof' ? drawRoof(scene, level, playerCat) : undefined
  const street = level.id === 'clinic' || level.id === 'market' ? drawStreet(scene, level, slides) : undefined
  const suds = level.id === 'suds' ? drawSuds(scene, level, slides) : undefined
  const parcel = level.id === 'parcel' ? drawParcel(scene, level, slides) : undefined
  const christmas = level.id === 'christmas' ? drawChristmas(scene, level) : undefined
  const store = level.id === 'store' ? drawStore(scene, level) : undefined
  const garden = level.id === 'garden' ? drawGarden(scene, level) : undefined
  const kitchen = level.id === 'kitchen' ? drawKitchen(scene, level) : undefined
  const laundry = balcony ? drawBalcony(scene, level, slides) : undefined
  const moving: (() => void)[] = []
  for (const { id, art, x, y, width, height } of level.platforms) {
    if (!art) continue
    const bottom = art === 'sofa' ? y + 172 : y + height
    if (!slides.has(id)) scene.add.ellipse(x + width / 2, bottom, width + 15, 18, 0x733b21, 0.24)
    const image = store ? scene.add.image(x, y, 'goods', art)
      : christmas ? scene.add.image(x, y, 'festive', art)
      : garden ? scene.add.image(x, y, 'outdoors', art)
      : balcony ? scene.add.image(x, y, 'laundry', art)
      : kitchen ? scene.add.image(x, y, 'cookware', art)
      : art === 'sofa' || art === 'stool' ? scene.add.image(x, y, art) : prop(x, y, art)
    const slide = slides.get(id)
    if (slide) moving.push(() => image.setPosition(slide.x, slide.y))
    image.setOrigin(0).setDisplaySize(width, bottom - y)
  }
  let check: Phaser.GameObjects.Graphics | undefined
  if (checkpoint) {
    const mat = prop(checkpoint.x, checkpoint.y + 8, 'rug')
    if (parcel) mat.setScale(.61, .72)
    const flag = scene.add.image(checkpoint.x - (parcel ? 100 : 126), checkpoint.y, 'signs', 'flag').setOrigin(0, 1)
    check = scene.add.graphics().setPosition(flag.x + 22, flag.y - 8)
    check.lineStyle(6, 0x25877e).lineBetween(11, -96, 19, -88).lineBetween(19, -88, 34, -102)
  }
  const spill = water.x + water.width / 2
  const puddle = balcony || store || parcel || suds || roof || street ? undefined : prop(spill, water.y - 2, 'water')
  const warning = balcony || store || parcel || suds || roof || street ? undefined : scene.add.image(spill, water.y - 66, 'signs', 'warning').setScale(0.8)

  const fish = level.fish.map(({ x, y, id }) => {
    const hidden = id === 'low' || id === 'fish3' || id === 'under'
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
  const robot = 'robot' in level ? drawRobot(scene, level, prop) : undefined
  const camera = scene.cameras.main.setBounds(0, 0, level.worldBounds.width, viewport.height)

  return (run: RunState, x: number, y: number, facing: number) => {
    roof?.(run, x)
    street?.(run, x, y, facing)
    suds?.(run)
    parcel?.(run, x, y)
    christmas?.(run)
    store?.(run)
    garden?.(run)
    kitchen?.(run)
    laundry?.(run)
    for (const sync of moving) sync()
    const phase = waterPhase(water, run.elapsedMs)
    warning?.setVisible(phase !== 'off')
    puddle?.setVisible(phase === 'on')
    const t = reduced ? 0 : run.elapsedMs / 280
    const scroll = Math.max(0, Math.min(x - viewport.width * 0.4, level.worldBounds.width - viewport.width))
    // Keep the printer and the parcel in frame together while the cat circles the box.
    const hold = level.id === 'parcel' ? Math.max(0, Math.min((x - 3500) * .4, 288, (4950 - x) * .5)) :
      run.prank instanceof Market && run.prank.phase === 'chasing' ?
        Math.max(0, Math.min((x - chase.start) * .5, 125, (chase.finish - x) * .5)) : 0
    camera.setScroll(Math.round(scroll - hold), 0)
    check?.setVisible(run.checkpoint === checkpoint)
    for (const { icon, y, id, hidden } of fish) {
      icon.setVisible(!run.collectedIds.has(id))
      icon.y = y + Math.sin(t) * (hidden ? 2 : 6)
    }
    glow.setScale(1 + 0.055 * Math.sin(t))
    if (warning) warning.y = water.y - 66 + 4 * Math.sin(t)
    robot?.(run)
    const shown = visitorCount(run.falls)
    const screenX = x - camera.scrollX
    visitors.forEach(({ group, body, baseX, baseY }, i) => {
      const visible = i < shown
      group.setVisible(visible)
      if (!visible) return
      const look = screenX >= baseX ? 1 : -1
      body.setScale(look * 0.68, 0.68)
      group.y = baseY + (reduced ? 0 : Math.sin(t * 1.1 + i * 1.4) * 3)
    })
  }
}

function drawRobot(scene: Scene, level: RobotLevel, prop: (x: number, y: number, frame: string) => Phaser.GameObjects.Image) {
  const { robot } = level
  const kitchen = level.id === 'kitchen'
  if (!kitchen) scene.add.ellipse(robot.target + 34, robot.y, 128, 24, 0x683429, 0.3)
  if (!kitchen) prop(robot.target + 34, robot.y - 6, 'pillow').setScale(0.61, 0.27)
  const bot = prop(0, robot.y - 27, 'robot')
  const lamp = scene.add.circle(0, robot.y - 44, 7, 0xffffad).setStrokeStyle(2, 0x23796b)
  const light = scene.add.circle(0, robot.y - 45, 23, 0xfcff7c, 0.43)
  const cup = kitchen ? undefined : prop(0, 0, 'cup').setOrigin(0.4, 1)
  return (run: RunState) => {
    if (!('robotX' in run.prank)) return
    const { prank } = run
    bot.x = lamp.x = light.x = prank.robotX
    light.setVisible(prank.lit)
    lamp.setFillStyle(prank.lit ? 0xffff80 : 0x3c716b)
    const pose = prank.pose
    cup?.setPosition(pose.x, pose.y).setAngle(pose.angle)
  }
}
