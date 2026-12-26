import { unlockChristmasPhoto } from '../systems/photoSettings'
import { bindCamera } from './camera'
import { isChallengeLevel, levelMusic } from '../levels'
import { Clinic } from '../systems/clinic'
import { Rooftop } from '../systems/roof'
import { Market } from '../systems/market'
import { WashCycle } from '../systems/suds'
import { Dispatch, scanHits } from '../systems/dispatch'
import { freight } from '../levels/parcel'
import { Bells } from '../systems/bells'
import { openShare } from './share'
import { standings } from './standings'
import { book } from '../systems/challengeBook'
import { returnResult, watchSync } from '../systems/challengeSync'
import { advance, newRace, route, syncEnabled, ticket, total, type Race, type Ticket } from '../systems/tournament'
import { compare, scoreText, verdict } from '../systems/challenge'
import { Checkout } from '../systems/checkout'
import { homecoming } from '../entities/homecoming'
import { DogWatch } from '../systems/dogWatch'
import { hintFor, strikeHint } from '../systems/hints'
import { Laundry } from '../systems/laundry'
import { pauseMusic, play, reduced, resumeMusic, setMusic, setMusicDucked, unlockSound } from '../systems/feedback'
import { Physics, Scene, Scenes } from 'phaser'
import { cats, type Cat } from '../config/cats'
import { actions, checkout, dropHeight, movement } from '../config/game'
import { createCat } from '../entities/cat'
import { drawRoom } from '../entities/room'
import { blockedAbove, type PlayableLevel, type Point } from '../levels/lounge'
import { visitorCount } from '../systems/catMood'
import { bindControls } from '../systems/controls'
import { buildCrimeReport } from '../systems/report'
import { inWater } from '../systems/water'
import { hasUnsavedResults } from '../systems/career'
import { clock, RunState } from '../systems/run'

function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text
}

export class Room extends Scene {
  constructor(private readonly level: PlayableLevel) {
    super(level.id)
  }

  create(player: { cat: Cat; name: string; race?: Race }) {
    const { level } = this
    const { race } = player
    const cup = race?.mode === 'all'
    const rival = race?.target
    const challenge = race?.target?.scores[race.done.length]
    const next = race && !cup ? null : ({ lounge: 'kitchen', kitchen: 'balcony', balcony: 'garden', garden: 'store', store: race ? null : 'parcel', parcel: 'suds', suds: 'clinic', clinic: 'market', market: 'roof', roof: null, christmas: null } as const)[level.id]
    const room = document.querySelector<HTMLElement>('#room')!
    const find = (selector: string) => room.querySelector<HTMLElement>(selector)!
    const landing = find('#landing')
    const position = room.querySelector<HTMLProgressElement>('#position')!
    const goal = find('#goal')
    const timer = room.querySelector<HTMLTimeElement>('#time')!
    const count = find('#count')
    const paw = find('#mischief')
    const toolbar = find('.toolbar')
    const pause = find('#pause')
    const result = find('#result')
    const ending = find('#ending')
    room.setAttribute('aria-label', level.chapter)
    room.classList.toggle('tutorial', level.id === 'lounge' || level.id === 'christmas')
    position.setAttribute('aria-label', { lounge: '客厅位置', kitchen: '厨房位置', balcony: '阳台位置', garden: '花园位置', parcel: '快递站位置', suds: '洗衣店位置', clinic: '医院位置', market: '夜市位置', roof: '屋顶位置', store: '便利店位置', christmas: '雪地位置' }[level.id])
    const target = find('#target')
    target.hidden = !race
    if (race) {
      const prefix = cup ? `第 ${race.done.length + 1}/5 关　` : ''
      setText(target, prefix + (challenge ? '好友 ' + scoreText(challenge) : '发起挑战'))
    }
    const share = find('#challenge')
    share.hidden = !isChallengeLevel(level.id) || cup && !!next
    setText(share, rival ? '回敬好友' : '好友挑战')
    const again = find('#again')
    again.hidden = cup && !!next
    setText(again, cup ? '重赛五关' : '再玩一次')
    const board = find('#standings')
    board.hidden = !cup
    result.classList.toggle('cup', cup)
    const socks = find('#socks')
    socks.hidden = level.id !== 'clinic' && level.id !== 'suds' && level.id !== 'balcony' && level.id !== 'christmas'
    setText(find('.chapter'), level.chapter)
    find('#next').hidden = !next
    if (next) setText(find('#next'), '下一关 · ' + { kitchen: '厨房', balcony: '阳台', garden: '花园', store: '便利店', parcel: '快递大逃亡', suds: '泡泡洗衣店', clinic: '宠物医院惊魂', market: '夜市大作战', roof: '屋顶上的猫' }[next])
    find('#again').classList.toggle('primary', !next)
    const world = this.physics.world
    const { width, height } = level.worldBounds
    world.setBounds(0, 0, width, height)
    position.max = width
    const cat = createCat(this, player.cat)
    setText(find('#player-name'), player.name)
    setText(find('#winner'), player.name)
    const { body } = cat
    const slides = new Map<string, Physics.Arcade.Body>()
    let surface: PlayableLevel['platforms'][number] | undefined
    let run: RunState
    let stayHidden = false

    for (const p of level.platforms) {
      let platform: Physics.Arcade.Body | Physics.Arcade.StaticBody
      if (p.slide || p.lift) {
        // Arcade transfers the moving body's displacement to a standing rider.
        platform = this.physics.add.body(p.x, p.y, p.width, p.height)
        platform.setAllowGravity(false).setImmovable(true).setFrictionX(1)
        platform.checkCollision.down = platform.checkCollision.left = platform.checkCollision.right = false
        slides.set(p.id, platform)
      } else {
        platform = this.physics.add.staticBody(p.x, p.y, p.width, p.height)
      }
      if (p.oneWay) platform.checkCollision.down = platform.checkCollision.left = platform.checkCollision.right = false
      this.physics.add.collider(body, platform, () => {
        if (Math.abs(body.bottom - platform.y) < 0.01 && body.onFloor()) surface = p
      })
    }

    const gate = level.id === 'store' || level.id === 'clinic' ? this.physics.add.collider(body, this.physics.add.staticBody(
      level.door.x - checkout.doorWidth / 2, 0, checkout.doorWidth, level.door.y)) : undefined
    const renderRoom = drawRoom(this, level, slides, player.cat)
    const finale = (level.id === 'store' || level.id === 'roof') && !race
    let stopStory: (() => void) | undefined
    const clearStory = () => {
      stopStory?.()
      stopStory = undefined
      ending.hidden = true
    }
    const controls = new AbortController()
    const options = { signal: controls.signal }
    const replyStatus = find('#reply-status')
    replyStatus.hidden = true
    watchSync(text => setText(replyStatus, text), controls.signal)
    bindCamera(room, this.game.canvas, level.chapter.split(' · ').pop()!, controls.signal)
    const { input, reset } = bindControls(room, controls.signal)

    let finishedTicket: Ticket
    let following: Race | undefined
    let spent = race?.spent ?? 0
    let falls = race?.falls ?? 0
    const progress = () => ({ spent: spent + Math.round(run.elapsedMs), falls: falls + run.falls })
    const checkpoint = () => {
      if (cup && !run.finished) book.checkpoint({ ...race, ...progress() })
    }
    share.addEventListener('click', () => openShare(finishedTicket, share, room), options)

    const refresh = () => {
      const x = body.center.x
      renderRoom(run, x, body.bottom, cat.facing)
      if (position.value !== x) position.value = x
      const duration = `PT${(run.elapsedMs / 1000).toFixed(1)}S`
      if (timer.dateTime !== duration) timer.dateTime = duration
      setText(timer, clock(spent + run.elapsedMs))
      setText(count, `${run.collectedIds.size}/${level.fish.length}`)
      if (run.prank instanceof Clinic) setText(socks, (run.prank.key ? '钥匙 ✓' : '笼门') + ' ' + run.prank.opened.size + '/3')
      if (run.prank instanceof WashCycle) setText(socks, `洗涤剂 ${run.prank.tipped.size}/3`)
      if (run.prank instanceof Bells) setText(socks, `铃铛 ${run.prank.rung.size}/3`)
      if (run.prank instanceof Laundry) setText(socks, `袜子 ${run.prank.count}/3`)
      const message = hintFor(run, x, body.bottom)
      if (goal.textContent !== message) {
        goal.textContent = message
        goal.hidden = !message
        goal.classList.toggle('lit', message === strikeHint)
      }
      paw.classList.toggle('done', run.prankDone)
      room.classList.toggle('flat', cat.flat)
      room.dataset.mood = cat.mood
      room.dataset.visitors = String(visitorCount(run.falls))
    }
    const respawn = (mistake = false) => {
      stayHidden = false
      if (run.prank instanceof Dispatch || run.prank instanceof WashCycle) run.prank.detach()
      reset()
      surface = undefined
      landing.textContent = ''
      cat.reset(run.checkpoint.x, run.checkpoint.y - dropHeight, mistake)
      refresh()
    }
    const restart = () => {
      if (cup && run) {
        const previous = progress()
        spent = previous.spent
        falls = previous.falls
      }
      run = new RunState(level)
      checkpoint()
      for (const p of level.platforms) {
        if (p.lift || p.slide) {
          const platform = slides.get(p.id)!
          platform.reset(p.x, p.y)
          platform.enable = true
          if (p.slide) platform.velocity[p.slide.axis ?? 'x'] = p.slide.speed
        }
      }
      toolbar.inert = false
      result.hidden = pause.hidden = true
      clearStory()
      if (gate) gate.active = true
      world.resume()
      setMusicDucked(false)
      setMusic(levelMusic(level.id))
      if (document.documentElement.dataset.view !== 'portrait') resumeMusic()
      respawn()
    }

    const freeze = () => {
      reset(true)
      body.setVelocityX(0)
      toolbar.inert = true
      world.pause()
    }
    const showScore = () => {
      if (!run.finished || !result.hidden) return
      clearStory()
      result.classList.toggle('celebrate', !race && !reduced)
      result.hidden = false
      if (again.hidden) find('#next').focus()
      else again.focus()
    }
    ending.addEventListener('click', showScore, options)
    const finish = () => {
      if (run.finished) return
      const by = { cat: player.cat.id, name: player.name }
      if (level.id === 'christmas' && !race) unlockChristmasPhoto()
      const record = run.finish(race ? 'challenge' : 'adventure', by)
      const discoveries = find('#discoveries')
      discoveries.hidden = !run.discoveries.length
      setText(discoveries, run.discoveries.join(' · '))
      freeze()
      play('win')
      if (finale) {
        setMusicDucked(false)
        setMusic('ending', { delaySec: 0.45 })
        resumeMusic()
      } else {
        setMusicDucked(true)
      }
      const stars = find('#stars')
      stars.setAttribute('aria-label', `${run.stars} 星`)
      stars.querySelectorAll('svg').forEach((star, i) => star.classList.toggle('earned', i < run.stars))
      const score = { stars: run.stars, ms: Math.round(run.elapsedMs), falls: run.falls }
      if (race) {
        following = advance({ ...race, spent, falls }, score)
        if (cup) {
          book.checkpoint(next ? following : undefined)
          standings(board, race.mode, following.done, rival)
          const mine = total(following.done)
          const other = rival && total(rival.scores.slice(0, following.done.length))
          let caption = next ? '五关全能赛 · 还剩 ' + (route(race.mode).length - following.done.length) + ' 关' : '五关全能赛 · 完赛！'
          if (other) {
            const diff = compare(mine, other)
            caption = next ? (diff > 0 ? '暂时领先' : diff < 0 ? '暂时落后' : '暂时打平') : verdict(mine, other)
          }
          setText(find('#best'), caption)
        } else if (challenge) {
          setText(find('#summary'), `我 ${scoreText(score)}　好友 ${scoreText(challenge)}`)
          setText(find('#best'), verdict(score, challenge))
        } else {
          setText(find('#summary'), scoreText(score))
          setText(find('#best'), '单关挑战完成 · 邀请好友来比一比')
        }
        if (!next) {
          finishedTicket = ticket(race.mode, race.by, following.done, rival?.id === 'legacy' ? undefined : rival?.id)
          if (rival) {
            if (race.returnScore === 'anonymous') delete finishedTicket.by
            book.record(finishedTicket, rival)
            if (syncEnabled && race.returnScore && rival.id.length === 32) {
              replyStatus.hidden = false
              returnResult(finishedTicket)
            }
          }
        }
      } else if (level.id === 'christmas') {
        setText(find('#summary'), `用时 ${timer.textContent}　鱼干 ${count.textContent}`)
        setText(find('#best'), '圣诞彩蛋 · 不计入冒险成绩')
      } else if (record) {
        if (isChallengeLevel(level.id)) finishedTicket = ticket(level.id, by, [score])
        const { balance, unlocked } = run.rewards!
        const prize = unlocked.length ? '　解锁 ' + unlocked.join('、') : ''
        setText(find('#summary'), `用时 ${timer.textContent}　鱼干 ${count.textContent}　余额 ${balance}${prize}`)
        const warning = hasUnsavedResults() ? '　新进度仅本页有效' : ''
        setText(find('#best'), `最佳 ${record.bestStars} 星　最快 ${clock(record.bestTimeMs)}${warning}`)
      }
      setText(find('#title'), run.prankDone ? '捣蛋成功 · ' + level.title : '捣蛋未完成 · 乖巧小猫')
      const report = buildCrimeReport(run)
      const portrait = find('#result-portrait')
      portrait.style.setProperty('--cat-count', String(cats.length))
      portrait.style.backgroundPositionY = `${100 * player.cat.row / (cats.length - 1)}%`
      const stamp = find('#stamp')
      setText(stamp, report.stamp)
      stamp.className = run.prankDone ? 'prank' : run.stars >= 2 ? 'fish' : 'clean'
      setText(find('#loss'), report.lossText)
      setText(find('#pressure'), report.pressureText)
      setText(find('#falls'), report.fallsText)
      setText(find('#mood'), report.mood)
      setText(find('#crime-note'), report.crimeNote)
      if (run.rewards && (finale || !reduced)) {
        ending.classList.toggle('still', reduced)
        setText(find('#score'), finale ? '看看成绩' : '跳过 · 看成绩')
        stopStory = homecoming(this, player.cat, run, ending, showScore)
      } else showScore()
    }

    const visit = (feet: Point, ms: number) => {
      const { checkpoint, goal } = level
      const clinic = run.prank instanceof Clinic ? run.prank : undefined
      const market = run.prank instanceof Market ? run.prank : undefined
      const noticed = clinic?.observe(feet, cat.flat, ms)
      if (clinic && gate && gate.active && clinic.key) {
        gate.active = false
        play('bell')
      }
      const chasing = market?.phase === 'chasing'
      const rooftop = run.prank instanceof Rooftop ? run.prank : undefined
      const attempts = rooftop?.attempts
      const caught = market?.observe(feet.x) || rooftop?.observe(feet, cat.flat, ms)
      if (rooftop && rooftop.attempts !== attempts) run.checkpoint = rooftop.level.dock
      if (!chasing && market?.phase === 'chasing') {
        run.checkpoint = market.level.dock
        play('bark')
      }
      const spotted = run.prank instanceof DogWatch && run.prank.observe(feet, cat.flat, ms)
      const dispatch = run.prank instanceof Dispatch ? run.prank : undefined
      const scanned = level.id === 'parcel' && scanHits(level, feet, cat.flat)
      if (scanned && dispatch) dispatch.scanned = true
      if (noticed || caught || scanned || spotted || inWater(level, feet, run.elapsedMs)) {
        play(noticed || scanned || (rooftop && caught) ? 'punch' : spotted || caught ? 'bark' : 'splash')
        clinic?.resetToy()
        market?.retryChase()
        rooftop?.retry()
        run.falls++
        respawn(true)
        return
      }
      if (checkpoint && surface && feet.y === checkpoint.y && Math.abs(feet.x - checkpoint.x) <= 170) {
        run.checkpoint = checkpoint
      }
      if (level.id === 'clinic' && surface && feet.y === level.wardMat.y && Math.abs(feet.x - level.wardMat.x) <= 170) {
        run.checkpoint = level.wardMat
      }
      if ('dock' in level && surface && feet.y === level.dock.y && Math.abs(feet.x - level.dock.x) <= 170) {
        run.checkpoint = level.dock
      }
      if (level.id === 'parcel' && dispatch && surface) {
        if (!dispatch.secret && feet.y === level.secret.y && Math.abs(feet.x - level.secret.x) <= freight.secretRadius) {
          dispatch.secret = true
          play('success')
        }
      }
      const touches = (point: Point, radius: number) => body.left <= point.x + radius &&
        body.right >= point.x - radius && body.top <= point.y + radius && body.bottom >= point.y - radius
      for (const fish of level.fish) {
        if (!run.collectedIds.has(fish.id) && touches(fish, actions.fishRadius)) {
          run.collectedIds.add(fish.id)
          play('fish')
        }
      }
      refresh()
      if (touches({ x: goal.x, y: goal.y - 44 }, 43)) finish()
    }

    const step = (seconds: number) => {
      if (world.isPaused || run.finished) return
      const ms = seconds * 1000
      run.elapsedMs += ms
      const wash = run.prank instanceof WashCycle ? run.prank : undefined
      if (surface && wash) {
        const earned = wash.gold
        wash.land(surface)
        if (!earned && wash.gold) play('success')
      }
      for (const p of level.platforms) {
        if (p.lift && wash) {
          const platform = slides.get(p.id)!
          const bubble = wash.bubbles.get(p.id)!
          const riding = surface === p
          const vy = bubble.step(ms, riding)
          if (platform.enable && bubble.popped) {
            platform.enable = false
            if (riding) surface = undefined
            if (Math.abs(body.center.x - p.x) < 640) play('splash')
          } else if (!platform.enable && !bubble.popped) {
            platform.reset(p.x, p.y)
            platform.enable = true
          }
          platform.setVelocityY(vy)
          if (riding) body.setVelocityY(vy)
        }
        if (!p.slide) continue
        const platform = slides.get(p.id)!
        const axis = p.slide.axis ?? 'x'
        const speed = platform.velocity[axis]
        if ((platform[axis] - p[axis]) * Math.sign(speed) >= p.slide.range - 1e-6) {
          platform.velocity[axis] = -speed
          // Match the new lift velocity before gravity acts on the next step.
          if (surface === p && axis === 'y') body.setVelocityY(-speed)
        }
      }
      body.updateCenter()
      const feet = { x: body.center.x, y: body.bottom }
      // Pausing clears all input. Give the player time to leave cover deliberately.
      if (stayHidden && (input.active('left') || input.active('right') || input.active('flatten') ||
        input.active('jump') || input.active('punch'))) stayHidden = false
      cat.setFlat(stayHidden || input.active('flatten') || (cat.flat && blockedAbove(feet, level.platforms)))
      if (cat.flat) run.flatTicks++
      const dispatch = run.prank instanceof Dispatch ? run.prank : undefined
      const climbing = run.prank instanceof Rooftop ? run.prank : dispatch
      const climber = climbing ?? wash
      const grip = climber?.grasp(feet, !!surface, cat.flat, Number(input.active('right')) - Number(input.active('left')))
      const { speed, jump, punch } = input.step(!!surface || !!grip, ms, cat.flat)
      const motion = wash ? wash.move(feet, speed, jump, ms, cat.flat) :
        climbing instanceof Rooftop ? climbing.move(feet, speed, jump, ms, body.velocity.y < 0) :
        dispatch?.move(feet, speed, jump, ms)
      cat.turn(motion && grip && jump ? motion.vx : speed)
      body.setVelocityX(motion?.vx ?? speed)
      if (motion?.vy !== undefined) body.setVelocityY(motion.vy)
      if (jump) {
        body.setVelocityY(-movement.jumpSpeed)
        play('jump')
      }
      if (gate && run.prank instanceof Checkout) {
        run.prank.observe(feet, cat.flat, cat.facing, ms)
        gate.active = !run.prank.open
      }
      const done = run.prankDone
      const clinic = run.prank instanceof Clinic ? run.prank : undefined
      const quietMs = clinic?.quietMs ?? 0
      if (punch && cat.punch()) {
        const hit = run.swat(feet, cat.facing)
        const rangBell = run.prank instanceof Bells || clinic &&
          ((!done && run.prankDone) || (clinic.distraction === 'bell' && clinic.quietMs > quietMs))
        play(hit && rangBell ? 'bell' : 'punch')
      }
      run.prank.step(ms)

      const standing = !!surface && !jump
      const hasInput = input.active('left') || input.active('right') || input.active('jump') ||
        input.active('punch') || input.active('flatten') || jump || punch
      setText(landing, standing ? `${player.name}已落在${surface!.label}上` : '')
      cat.render(ms, standing, hasInput, run.collectedIds.size, !!grip && !jump)
      visit(feet, ms)
      if (!done && run.prankDone) play('success')
      if (clinic?.distraction === 'dog' && clinic.quietMs > quietMs) play('bark')
      surface = undefined
    }

    restart()
    room.hidden = false
    world.on(Physics.Arcade.Events.WORLD_STEP, step)
    const suspend = () => {
      if (run.finished || world.isPaused) return
      checkpoint()
      stayHidden = run.prank instanceof Rooftop ? run.prank.sheltered : run.prank instanceof DogWatch && run.prank.hiddenAt !== undefined
      freeze()
      pauseMusic()
      pause.hidden = false
    }
    const home = () => {
      checkpoint()
      this.scene.start('home')
    }
    find('#back').addEventListener('click', home, options)
    find('#home-again').addEventListener('click', home, options)
    find('#retry').addEventListener('click', restart, options)
    if (next) find('#next').addEventListener('click', () => this.scene.start(next, { ...player, race: following }), options)
    again.addEventListener('click', () => {
      if (cup) this.scene.start('lounge', { ...player, race: { ...newRace('all', race.by, rival), returnScore: race.returnScore } })
      else restart()
    }, options)
    find('#suspend').addEventListener('click', suspend, options)
    find('#resume').addEventListener('click', () => {
      unlockSound()
      resumeMusic()
      reset()
      pause.hidden = true
      toolbar.inert = false
      world.resume()
    }, options)
    window.addEventListener('blur', suspend, options)
    window.addEventListener('pagehide', suspend, options)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend()
    }, options)
    this.game.events.on('portrait', suspend)
    if (document.documentElement.dataset.view === 'portrait') suspend()
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('portrait', suspend)
      world.off(Physics.Arcade.Events.WORLD_STEP, step)
      clearStory()
      controls.abort()
      setMusicDucked(false)
      reset()
      room.hidden = true
      delete room.dataset.mood
      delete room.dataset.visitors
      landing.textContent = ''
    })
  }
}
