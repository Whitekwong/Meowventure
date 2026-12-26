import { reduced } from '../systems/feedback'
import { Geom, type Scene } from 'phaser'
import { cats, type Cat } from '../config/cats'
import { actions, catBody, details } from '../config/game'
import { CatMood, visualFacingFor } from '../systems/catMood'

export function createCat(scene: Scene, cat: Cat) {
  const texture = scene.textures.get('cat')
  for (const { id, row } of cats) {
    if (texture.has(id)) continue
    texture.add(id, 0, 0, row * 84, 116, 84)
    texture.add(id + '-tail', 0, 116, row * 84, 44, 84)
    texture.add(id + '-paw', 0, 160, row * 84, 24, 84)
  }

  const body = scene.physics.add.body(0, 0, catBody.width, catBody.height)
  // Leave room for the nose and whiskers beyond the narrower collision box.
  const { width, height } = scene.physics.world.bounds
  const margin = (texture.get(cat.id).width - body.width) / 2 + 6
  body.setBoundsRectangle(new Geom.Rectangle(margin, 0, width - margin * 2, height))
  body.setCollideWorldBounds(true)

  // Local origin is the center of the feet. Only the art mirrors or stretches.
  const shadow = scene.add.ellipse(0, 0, 88, 12, 0x673120, 0.28).setDepth(1)
  const sprite = scene.add.container(0, 0).setDepth(2)
  const tail = scene.add.image(-24, -24, 'cat', cat.id + '-tail').setOrigin(38 / 44, 60 / 84)
  const torso = scene.add.image(0, 0, 'cat', cat.id).setOrigin(56 / 116, 1)
  const paws = [-10, 23, -21, 11].map(x => scene.add.image(x, -23, 'cat', cat.id + '-paw').setOrigin(0.5, 61 / 84))
  const sleeve = scene.add.graphics()
  sleeve.fillStyle(cat.arm).lineStyle(3, 0x502d28)
  sleeve.fillRoundedRect(18, -34, 62, 21, 10).strokeRoundedRect(18, -34, 62, 21, 10)
  sleeve.fillStyle(cat.paw).fillCircle(76, -24, 13).strokeCircle(76, -24, 13)
  const marks = scene.add.image(12, -69, 'signs', 'swipe').setOrigin(0)
  const swipe = scene.add.container(0, 0, [sleeve, marks]).setVisible(false)

  const sweat = scene.add.graphics().setPosition(44, -64).setVisible(false)
  sweat.fillStyle(0x7cc7f4).lineStyle(2.5, 0x392d37)
  sweat.beginPath().moveTo(0, -10).lineTo(7, 2).arc(0, 4, 7, 0, Math.PI, false).closePath()
  sweat.fillPath().strokePath()
  sweat.fillStyle(0xffffff).fillCircle(-2, 1, 2)

  const groomMark = scene.add.graphics().setPosition(34, -42).setVisible(false)
  groomMark.lineStyle(3, 0xff8ea8).beginPath().arc(0, 0, 6, 0.2, Math.PI - 0.2, false).strokePath()
  groomMark.fillStyle(0xffd451)
  groomMark.fillCircle(10, -8, 2.5).fillCircle(14, 3, 2)

  sprite.add([tail, ...paws, torso, swipe, sweat, groomMark])

  const mood = new CatMood()
  let facing = 1
  let swipeMs = 0
  let grounded = false
  let landedAt = -Infinity
  let time = 0
  let stride = 0

  return {
    body,
    get flat() { return body.height === actions.flatHeight },
    get facing() { return facing },
    get mood() { return mood.state },
    setFlat(flat: boolean) {
      const height = flat ? actions.flatHeight : catBody.height
      if (body.height === height) return
      body.y = body.bottom - height
      body.setSize(catBody.width, height, false)
      if (flat) swipeMs = 0
    },
    turn(speed: number) {
      if (speed) facing = Math.sign(speed)
    },
    punch() {
      if (swipeMs > 0 || this.flat) return false
      swipeMs = actions.punchMs
      return true
    },
    markMistake() {
      mood.markMistake()
    },
    reset(x: number, y: number, mistake = false) {
      this.setFlat(false)
      if (mistake) mood.markMistake()
      else mood.reset()
      swipeMs = 0
      swipe.setVisible(false)
      sweat.setVisible(false)
      groomMark.setVisible(false)
      torso.angle = 0
      sprite.setScale(1).setAngle(0)
      facing = 1
      grounded = false
      body.reset(x - body.width / 2, y - body.height)
      sprite.setPosition(x, y)
      shadow.setVisible(false)
    },
    render(deltaMs: number, standing: boolean, hasInput = false, fishCount = 0, climbing = false) {
      time += deltaMs
      if (standing && !grounded) landedAt = time
      grounded = standing
      const dx = body.x - body.prev.x
      swipeMs = Math.max(0, swipeMs - deltaMs)
      swipe.setVisible(swipeMs > 0).setScale(reduced ? 1 : 0.8 + 0.35 * Math.sin(Math.PI * swipeMs / actions.punchMs), 1)
      const running = standing && Math.abs(dx) > 0.1
      if (running) stride += Math.abs(dx)
      else stride = 0

      mood.step({ deltaMs, standing, moving: running, flat: this.flat, hasInput, punching: swipeMs > 0 })
      const grooming = mood.state === 'grooming'
      const embarrassed = mood.state === 'embarrassed'

      const beat = Math.floor(stride / 24) % 4
      const air = !standing
      const squash = Math.max(0, 1 - (time - landedAt) / 100)
      const bend = air ? -0.1 : 0.16 * squash
      const breath = running || air || grooming ? 0 : Math.sin(time / 310) * 0.018
      const plump = 1 + Math.min(fishCount, 5) * details.plumpPerFish
      const drawFacing = visualFacingFor(facing, mood, reduced)
      sprite.setPosition(body.center.x, body.bottom)
      sprite.angle = climbing ? -24 * facing : 0
      sprite.setScale(drawFacing * plump * (reduced ? 1 : 1 + bend / 2), reduced ? 1 : 1 - bend + breath)
      if (this.flat) sprite.setScale(facing * (1.18 + Math.min(fishCount, 5) * 0.015), 0.42)
      shadow.setVisible(standing).setPosition(body.center.x, body.bottom)

      const groomPhase = mood.groomMs / 170
      torso.y = grooming ? 3 : running && beat % 2 && !reduced ? -3 : 0
      torso.angle = grooming ? (reduced ? 5 : 6 + Math.sin(groomPhase) * 3) : 0
      tail.angle = reduced ? 0 : air ? -26 : running ? -16 + beat * 7 : grooming ? Math.sin(time / 480) * 5 : Math.sin(time / 370) * 7
      paws.forEach((paw, i) => {
        if (climbing) {
          const reach = !reduced && Math.floor(time / 135) % 2 === i % 2
          paw.angle = i % 2 ? -83 : -20
          paw.y = (i % 2 ? -42 : -23) - (reach ? 10 : 0)
          return
        }
        if (grooming) {
          if (i === 1) {
            paw.angle = reduced ? -68 : -68 - Math.sin(groomPhase) * 18
            paw.y = reduced ? -38 : -37 - Math.abs(Math.sin(groomPhase)) * 7
          } else {
            paw.angle = 0
            paw.y = -23
          }
          return
        }
        const phase = (beat + (i === 0 || i === 3 ? 2 : 0)) % 4
        const stretch = (i % 2 ? -1 : 1) * (body.velocity.y < 0 ? 38 : 16)
        paw.angle = air ? stretch : running ? Math.cos(phase * Math.PI / 2) * 31 : 0
        paw.y = -23 - (running && phase === 1 ? 6 : 0)
      })
      sweat.setVisible(embarrassed)
      if (embarrassed) sweat.y = reduced ? -64 : -64 + Math.sin(time / 90) * 2.5
      groomMark.setVisible(grooming)
      if (grooming) groomMark.setScale(reduced ? 1 : 0.9 + 0.14 * Math.sin(groomPhase))
    },
  }
}
