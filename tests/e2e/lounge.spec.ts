import { randomId, readInvite } from '../../src/systems/tournament'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'
import { readFileSync } from 'node:fs'
import { expect, test as base, type Page } from '@playwright/test'
import { cupMotion, physicsFps, watch } from '../../src/config/game'
import { balcony } from '../../src/levels/balcony'
import { kitchen } from '../../src/levels/kitchen'
import { parcel } from '../../src/levels/parcel'
import { waterPhase } from '../../src/systems/water'

const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('requestfailed', request => errors.push(`${request.url()} ${request.failure()?.errorText}`))
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
    })
    await use(page)
    expect(errors, '浏览器脚本、控制台和资源错误').toEqual([])
  },
})

// A landing can last less than the next locator polling interval while running.
async function landOn(page: Page, label: string) {
  await page.waitForFunction(name =>
    document.querySelector('#landing')?.textContent === `加菲猫已落在${name}上`,
    label, { timeout: 5000 })
}

async function reach(page: Page, x: number, left = false) {
  await page.waitForFunction(({ x, left }) => {
    const pos = document.querySelector<HTMLProgressElement>('#position')!.value
    return left ? pos <= x : pos >= x
  }, { x, left }, { timeout: 5000 })
}

// An already-lit lamp can go dark between observing it and delivering the input.
async function waitForNewSignal(page: Page) {
  await page.waitForSelector('#goal:not(.lit)', { timeout: 8000 })
  await page.waitForSelector('#goal.lit', { timeout: 8000 })
}

// Use the run clock, which stops on pause, to time later levels without HUD instructions.
async function waitForTime(page: Page, ready: (ms: number) => boolean) {
  await expect.poll(async () => {
    const duration = await page.locator('#time').getAttribute('datetime')
    return ready(Math.round(Number(duration!.slice(2, -1)) * 1000))
  }, { intervals: [50], timeout: 9000 }).toBe(true)
}

const dogCycle = watch.napMs + watch.warningMs + watch.lookMs
const nextNap = (page: Page) => waitForTime(page, ms => ms % dogCycle < 300)
const onWatch = (page: Page) => waitForTime(page, ms => ms % dogCycle > watch.napMs + watch.warningMs)

// Each rack starts at its midpoint and reverses at either end.
function rackHeight(id: string, ms: number) {
  const { y, slide } = balcony.platforms.find(p => p.id === id)!
  const { range, speed } = slide!
  const distance = (range + Math.abs(speed) * ms / 1000) % (4 * range)
  return y + Math.sign(speed) * (range - Math.abs(distance - 2 * range))
}

async function controls(page: Page, touch: boolean | undefined) {
  const session = await page.context().newCDPSession(page)
  const point = async (name: string, id: number) => {
    const box = (await page.getByRole('button', { name }).boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(48)
    expect(box.height).toBeGreaterThanOrEqual(48)
    return { id, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const right = touch ? await point('向右', 1) : null
  const jump = touch ? await point('跳跃', 2) : null
  const left = touch ? await point('向左', 3) : null
  const flat = touch ? await point('按住变猫饼', 4) : null
  const punch = touch ? await point('猫猫拳', 5) : null
  return {
    async hide() {
      if (flat) await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [flat] })
      else await page.keyboard.down('k')
    },
    async crawl(back = false) {
      const direction = back ? left : right
      if (flat && direction) await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [direction, flat],
      })
      else await page.keyboard.down('k')
    },
    async stand() {
      if (flat) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [flat] })
      else await page.keyboard.up('k')
    },
    async punch() {
      if (punch) await page.touchscreen.tap(punch.x, punch.y)
      else await page.keyboard.press('j')
    },
    async holdLeft() {
      if (left) await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [left] })
      else await page.keyboard.down('ArrowLeft')
    },
    async holdRight() {
      if (right) await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right] })
      else await page.keyboard.down('ArrowRight')
    },
    async jump(moving: boolean) {
      if (right && jump) {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart', touchPoints: moving ? [right, jump] : [jump],
        })
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [jump] })
        if (moving) await expect(page.getByRole('button', { name: '向右' })).toHaveClass(/pressed/)
      } else await page.keyboard.press('Space')
    },
    async release(back = false) {
      if (right) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      else await page.keyboard.up(back ? 'ArrowLeft' : 'ArrowRight')
    },
  }
}

test('按住方向连续跳上三级平台，失焦或旋转后清空输入并可重试', async ({ page, hasTouch }, info) => {
  const press = async (name: string) => {
    const button = page.getByRole('button', { name })
    const bounds = await button.boundingBox()
    expect(bounds?.width).toBeGreaterThanOrEqual(48)
    expect(bounds?.height).toBeGreaterThanOrEqual(48)
    if (hasTouch) await button.tap()
    else await button.click()
  }
  const capture = async (name: string) => {
    const path = info.outputPath(name + '.png')
    await page.screenshot({ path })
    await info.attach(name, { path, contentType: 'image/png' })
  }
  const start = page.getByRole('button', { name: '开始冒险' })
  const landing = page.locator('#landing')
  await page.goto('./')
  await expect(start).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await capture('home')
  await press('开始冒险')
  await expect(start).toBeHidden()
  await expect(page.getByRole('heading', { name: '向右跳上脚凳' })).toBeVisible()
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await capture('floor')
  const actions = await controls(page, hasTouch)
  await actions.holdRight()
  for (const name of ['脚凳', '沙发', '靠垫']) {
    if (name === '沙发') await reach(page, 590)
    if (name === '靠垫') await reach(page, 905)
    await actions.jump(true)
    await landOn(page, name)
  }
  await expect(page.locator('#count')).toHaveText('2/5')
  await actions.release()
  await capture('pillow')
  await press('重试')
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await expect(page.locator('#count')).toHaveText('0/5')
  await actions.holdRight()

  if (hasTouch) {
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByText('请横屏游玩')).toBeVisible()
    // Verify the game cleared the hold before lifting the physical contact.
    await expect(page.locator('#pad .pressed')).toHaveCount(0)
    await actions.release()
    await page.setViewportSize({ width: 844, height: 390 })
  } else {
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  }
  await expect(page.getByRole('button', { name: '继续游戏' })).toBeVisible()
  await press('继续游戏')
  await expect(page.locator('#pad .pressed')).toHaveCount(0)
  // The desktop key is still held. Stale input would land on the stool.
  await actions.jump(false)
  await expect(landing).toBeEmpty()
  await expect(landing).toHaveText('加菲猫已落在地面上')
  if (!hasTouch) await actions.release()
  await press('返回首页')
  await expect(start).toBeVisible()
  await press('开始冒险')
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await actions.holdRight()
  await actions.jump(true)
  await landOn(page, '脚凳')
  await actions.release()
})

test('按住后取消不会开始，重新输入可进入，刷新可回首页', async ({ page, hasTouch }) => {
  await page.goto('./')
  const start = page.getByRole('button', { name: '开始冒险' })
  await expect(start).toBeVisible()
  if (hasTouch) {
    const session = await page.context().newCDPSession(page)
    const box = (await start.boundingBox())!
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    await expect(start).toBeVisible()
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect(start).toBeVisible()
    await start.tap()
  } else {
    await start.hover()
    await page.mouse.down()
    await expect(start).toBeVisible()
    await page.mouse.move(1, 1)
    await page.mouse.up()
    await expect(start).toBeVisible()
    await start.focus()
    await page.keyboard.down('Space')
    await expect(start).toBeVisible()
    await start.click()
    await page.keyboard.up('Space')
  }
  await expect(page.locator('#landing')).toHaveText('加菲猫已落在地面上')
  await page.reload()
  await expect(start).toBeVisible()
})

test('竖屏首次加载、手动横屏和恢复自动旋转', async ({ page, hasTouch }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await page.evaluate(() => document.fonts.ready)
  const prompt = page.getByText('请横屏游玩')
  const start = page.getByRole('button', { name: '开始冒险' })
  await expect(prompt).toBeVisible()
  await expect(start).toBeHidden()
  await page.screenshot({ path: info.outputPath('portrait.png') })

  const activate = async (name: string) => {
    const button = page.getByRole('button', { name })
    if (hasTouch) await button.tap()
    else await button.click()
  }
  await activate('手动横屏')
  await expect(prompt).toBeHidden()
  await expect(start).toBeVisible()
  await expect(page.locator('canvas')).toBeInViewport({ ratio: 0.99 })
  await page.screenshot({ path: info.outputPath('manual.png') })
  await activate('开始冒险')
  await expect(page.locator('#landing')).toHaveText('加菲猫已落在地面上')
  await activate('恢复自动旋转')
  await expect(prompt).toBeVisible()

  if (hasTouch) {
    // A direction event can arrive before (or without) a viewport resize.
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setDeviceMetricsOverride', {
      mobile: true, width: 390, height: 844, deviceScaleFactor: 1,
      screenOrientation: { type: 'landscapePrimary', angle: 90 },
    })
    await expect(prompt).toBeHidden()
    await expect(page.getByRole('button', { name: '恢复自动旋转' })).toBeHidden()
    await activate('继续游戏')
    const actions = await controls(page, hasTouch)
    await actions.holdRight()
    await actions.jump(true)
    await landOn(page, '脚凳')
    await actions.release()
  }

  await page.setViewportSize({ width: 844, height: 390 })
  if (!hasTouch) await activate('继续游戏')
  const box = (await page.locator('canvas').boundingBox())!
  expect(box.width / box.height).toBeCloseTo(16 / 9)
  await expect(page.locator('canvas')).toBeInViewport({ ratio: 0.99 })
  await activate('返回首页')
  await expect(start).toBeVisible()
})

test('切后台清空方向和排队的跳跃，恢复后可反向走下脚凳', async ({ page, hasTouch }) => {
  await page.goto('./')
  await page.getByRole('button', { name: '开始冒险' }).click()
  const landing = page.locator('#landing')
  await expect(landing).toHaveText('加菲猫已落在地面上')
  const actions = await controls(page, hasTouch)
  await actions.holdRight()
  await actions.jump(true)
  await landOn(page, '脚凳')

  // Headless Chromium keeps tabs visible, so simulate the background signal.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const resume = page.getByRole('button', { name: '继续游戏' })
  await expect(resume).toBeVisible()
  await expect(page.locator('#pad .pressed')).toHaveCount(0)
  await actions.release()
  await page.keyboard.press('Space')
  await expect(resume).toBeVisible()
  await resume.click()
  await landOn(page, '脚凳')
  if (hasTouch) {
    const session = await page.context().newCDPSession(page)
    const box = (await page.getByRole('button', { name: '向左' }).boundingBox())!
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    })
    await expect(landing).toHaveText('加菲猫已落在地面上')
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect(page.locator('#pad .pressed')).toHaveCount(0)
  } else {
    await page.keyboard.down('a')
    await expect(landing).toHaveText('加菲猫已落在地面上')
    await page.keyboard.up('a')
  }
})

test('双向钻沙发、折返收集、捣蛋、回地毯和三星通关', async ({ page, hasTouch }, info) => {
  test.setTimeout(90000)
  await page.goto('./')
  await page.locator('#start').click()
  const input = await controls(page, hasTouch)
  const at = (x: number) => reach(page, x)
  const jumpAt = async (x: number) => {
    await at(x)
    await input.jump(true)
  }
  const room = page.locator('#room')
  const count = page.locator('#count')
  const landing = page.locator('#landing')
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await input.holdRight()
  await jumpAt(405)
  await jumpAt(605)
  await jumpAt(940)
  await jumpAt(1180)
  await at(1590)
  await input.release()
  await expect(page.locator('#goal')).toHaveText('地毯已点亮')
  await expect(count).toHaveText('2/5')

  await input.holdLeft()
  await reach(page, 1455, true)
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await input.crawl(true)
  await reach(page, 1280, true)
  await input.stand()
  await expect(room).toHaveClass(/flat/)
  await reach(page, 750, true)
  await input.release(true)
  await expect(room).not.toHaveClass(/flat/)
  await expect(count).toHaveText('3/5')
  await input.holdRight()
  await at(754)
  await input.crawl()
  await at(935)
  await input.stand()
  await input.release()
  await expect(room).toHaveClass(/flat/)
  await input.jump(false)
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await page.screenshot({ path: info.outputPath('flat.png') })
  await input.holdRight()
  await at(1480)
  await expect(room).not.toHaveClass(/flat/)
  await jumpAt(1740)
  await jumpAt(1975)
  await at(2240)
  await input.release()
  await expect(count).toHaveText('4/5')
  await page.screenshot({ path: info.outputPath('table.png') })
  await waitForNewSignal(page)
  await input.punch()
  await expect(page.locator('#mischief')).toHaveClass(/done/)
  await input.holdRight()
  await jumpAt(2340)
  await at(2790)
  await reach(page, 1650, true)
  await input.release()
  await expect(count).toHaveText('4/5')
  await expect(page.locator('#mischief')).toHaveClass(/done/)
  await expect(landing).toHaveText('加菲猫已落在地面上')

  await input.holdRight()
  for (const x of [1740, 1975, 2340, 2705, 3040, 3280]) await jumpAt(x)
  await at(3480)
  await input.release()
  await expect(count).toHaveText('5/5')
  await page.screenshot({ path: info.outputPath('dinner.png') })
  await input.holdRight()
  await jumpAt(3490)
  await expect(page.locator('#ending')).toBeVisible()
  await input.release()
  await expect(page.locator('#prize')).toBeVisible()
  await expect(page.locator('#prize')).toContainText('骑扫地机器人')
  await page.waitForTimeout(650)
  await page.screenshot({ path: info.outputPath('ride.png') })
  await page.locator('#score').click()
  await expect(page.locator('#result')).toBeVisible()
  await expect(page.locator('#summary')).toContainText('余额 5')
  await expect(page.locator('#stars .earned')).toHaveCount(3)
  await expect(page.locator('#title')).toContainText('移动杯架')
  await expect(page.locator('#dossier')).toBeVisible()
  await expect(page.locator('#stamp')).toHaveText('惯犯实锤')
  await expect(page.locator('#loss')).toHaveText('¥ 90')
  await expect(page.locator('#pressure')).toHaveText('↑ 33')
  await expect(page.locator('#falls')).toHaveText('1 次')
  await expect(page.locator('#mood')).toHaveText('非常满意')
  await expect(page.locator('#crime-note')).toContainText('扫地机器人')
  await expect(page.locator('#discoveries')).toContainText('新档案「移动杯架」')
  const archive = await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!).archive)
  expect(archive.balance).toBe(5)
  expect(archive.cups).toBe(1)
  expect(archive.flatTicks).toBeGreaterThan(0)
  expect(archive.loss).toBe(90)
  await page.locator('#stamp').evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)))
  await page.screenshot({ path: info.outputPath('three-stars.png') })
  await page.locator('#again').click()
  await expect(count).toHaveText('0/5')
  await expect(page.locator('#mischief')).not.toHaveClass(/done/)
  await expect(page.locator('#result')).toBeHidden()
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await press('#back')
  await waitForHomeMusic(page)
  await page.reload()
  await page.getByRole('radio', { name: '布偶猫' }).check()
  await page.locator('#cat-name').fill('换班猫')
  await press('#open-career')
  await press('#open-archive')
  await expect(page.locator('#show-files')).toContainText('1/5')
  await page.screenshot({ path: info.outputPath('archive.png') })
  await press('#file-list button:first-child')
  await expect(page.locator('#culprit')).toHaveText('加菲猫')
  await expect(page.locator('#file-stamp')).toHaveText('惯犯实锤')
  await expect(page.locator('#file-stats')).toContainText('¥ 90')
  await expect(page.locator('#file-note')).toContainText('扫地机器人')
  await page.screenshot({ path: info.outputPath('first-card.png') })
  await press('#replay-file')
  await expect(page.locator('#player-name')).toHaveText('换班猫')
})

async function finishLounge(page: Page, input: Awaited<ReturnType<typeof controls>>) {
  await input.holdRight()
  for (const x of [405, 605, 940, 1180, 1740, 1975, 2340, 2705, 3040, 3280, 3490]) {
    await reach(page, x)
    await input.jump(true)
  }
  await expect(page.locator('#result')).toBeVisible()
  await input.release()
  await expect(page.locator('#stars .earned')).toHaveCount(1)
}

test('连续三次重试、暂停冻结和直达一星', async ({ page, hasTouch }, info) => {
  test.setTimeout(60000)
  await page.goto('./')
  await page.locator('#start').click()
  const input = await controls(page, hasTouch)
  for (let n = 0; n < 3; n++) {
    await input.holdRight()
    await reach(page, 420)
    await input.release()
    await page.locator('#retry').click()
    await expect(page.locator('#landing')).toHaveText('加菲猫已落在地面上')
    await expect(page.locator('#position')).toHaveJSProperty('value', 334)
  }
  await page.locator('#suspend').click()
  const time = await page.locator('#time').textContent()
  await page.waitForTimeout(1200)
  await expect(page.locator('#time')).toHaveText(time!)
  await page.locator('#resume').click()
  await finishLounge(page, input)
  await expect(page.locator('#title')).toContainText('捣蛋未完成')
  await page.screenshot({ path: info.outputPath('one-star.png') })
  await page.locator('#challenge').click()
  const link = await page.locator('#share-link').inputValue()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!).lounge)
  const parsed = readInvite(new URL(link).searchParams)
  expect(parsed).toMatchObject({ mode: 'lounge', scores: [{ stars: 1, ms: saved.bestTimeMs }] })
  await page.context().grantPermissions(['clipboard-write'])
  await page.locator('#copy-link').click()
  await expect(page.locator('#share-status')).toContainText('已复制')
  await page.locator('#close-share').click()
  await page.locator('#next').click()
  await expect(page.locator('#room')).toHaveAttribute('aria-label', '第二关 · 厨房滑滑梯')
  await landOn(page, '地面')
  await expect(page.locator('#count')).toHaveText('0/5')
  await page.locator('#back').click()
  await expect(page.locator('#start')).toBeVisible()
  await expect(page.locator('#kitchen')).toBeVisible()
  await page.locator('#open-gallery').click()
  await expect(page.locator('#prints button:enabled')).toHaveText(['毛线球的诱惑', '沙发上的午后'])
})

test('只完成一项附加目标得二星，刷新后保留纪录', async ({ page, hasTouch }, info) => {
  test.setTimeout(60000)
  await page.goto('./')
  await page.getByRole('radio', { name: '布偶猫' }).check()
  await page.getByRole('textbox', { name: '猫猫的名字' }).fill('小汤圆')
  await page.locator('#start').click()
  await expect(page.locator('#landing')).toHaveText('小汤圆已落在地面上')
  const input = await controls(page, hasTouch)
  async function jumpAt(...points: number[]) {
    for (const x of points) {
      await reach(page, x)
      await input.jump(true)
    }
  }
  await input.holdRight()
  await jumpAt(405, 605, 940, 1180)
  if (hasTouch) {
    await reach(page, 1600)
    await input.release()
    await input.holdLeft()
    await reach(page, 1455, true)
    await input.crawl(true)
    await reach(page, 1260, true)
    await input.stand()
    await reach(page, 1100, true)
    await input.release(true)
    await input.holdRight()
    await reach(page, 1480)
  }
  await jumpAt(1740, 1975)
  if (!hasTouch) {
    await reach(page, 2240)
    await input.release()
    await waitForNewSignal(page)
    await input.punch()
    await expect(page.locator('#mischief')).toHaveClass(/done/)
    await input.holdRight()
  }
  await jumpAt(2340, 2705, 3040, 3280, 3490)
  await expect(page.locator('#result')).toBeVisible()
  await input.release()
  await expect(page.locator('#win')).toHaveText('小汤圆吃到罐头啦！')
  await expect(page.locator('#stars .earned')).toHaveCount(2)
  await expect(page.locator('#title')).toContainText(hasTouch ? '捣蛋未完成' : '移动杯架')
  await page.screenshot({ path: info.outputPath('two-stars.png') })
  await page.locator('#next').click()
  await expect(page.locator('#room')).toHaveAttribute('aria-label', '第二关 · 厨房滑滑梯')
  await expect(page.locator('#landing')).toHaveText('小汤圆已落在地面上')
  await expect(page.locator('#player-name')).toHaveText('小汤圆')
  await page.reload()
  await expect(page.locator('#start')).toBeVisible()
  await expect(page.getByRole('radio', { name: '布偶猫' })).toBeChecked()
  await expect(page.locator('#cat-name')).toHaveValue('小汤圆')
  await page.screenshot({ path: info.outputPath('unlocked.png') })
  await page.locator('#open-career').click()
  await expect(page.locator('#case-list button').first()).toHaveAccessibleName(/2 星，最快/)
  await page.locator('#close-career').click()
  await page.locator('#kitchen').click()
  await expect(page.locator('#landing')).toHaveText('小汤圆已落在地面上')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!).lounge.bestStars)).toBe(2)
})

for (const complete of [false, true]) {
  test('厨房滑滑梯 · ' + (complete ? '面粉爪印、冲水回档和三星' : '滑动餐盘、暂停和普通通关'), async ({ page, hasTouch }, info) => {
    test.setTimeout(75000)
    await page.goto('./')
    await expect(page.locator('#start')).toBeVisible()
    await expect(page.locator('#kitchen')).toBeHidden()
    await page.evaluate(() => localStorage.setItem('meowventure.save.v1', JSON.stringify({
      version: 1, lounge: { bestStars: 2, bestTimeMs: 14000 },
    })))
    await page.reload()
    const press = async (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    await press('#kitchen')
    await landOn(page, '地面')
    const input = await controls(page, hasTouch)
    const count = page.locator('#count')
    const goal = page.locator('#goal')
    await expect(goal).toHaveText('餐盘会带着你移动')
    await expect(page.locator('#keys')).toBeHidden()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    const jumpAt = async (...xs: number[]) => {
      for (const x of xs) {
        await reach(page, x)
        await input.jump(true)
      }
    }
    const stopAt = async (x: number) => {
      await reach(page, x)
      await input.release()
    }
    if (!complete) {
      await input.holdRight()
      await jumpAt(340)
      await reach(page, 620)
      await reach(page, 250, true)
      await input.release()
      await expect(count).toHaveText('1/5')
      await press('#retry')
      await landOn(page, '地面')
      await expect(count).toHaveText('0/5')
    }
    await input.holdRight()
    await jumpAt(340, 565)
    await landOn(page, '第一只餐盘')
    if (!complete) {
      await input.release()
      const position = page.locator('#position')
      const x = await position.evaluate(el => (el as HTMLProgressElement).value)
      await expect.poll(async () => Math.abs(x - await position.evaluate(el => (el as HTMLProgressElement).value))).toBeGreaterThan(15)
      await press('#suspend')
      if (!hasTouch) await expect(page.locator('#keys')).toBeVisible()
      await press('#pause [data-mute]')
      await press('#pause [data-motion]')
      await expect(page.locator('#pause [data-mute]')).toHaveAttribute('aria-pressed', 'true')
      const paused = await position.evaluate(el => (el as HTMLProgressElement).value)
      await page.waitForTimeout(450)
      await expect(position).toHaveJSProperty('value', paused)
      await press('#resume')
      await input.holdRight()
    }
    await jumpAt(865)
    await landOn(page, '第二只餐盘')
    if (complete) {
      // Recheck alignment after releasing the controls. The plate keeps moving
      // during touch dispatch and will bring us back under the fish if we overshot.
      await stopAt(1100)
      await page.waitForFunction(() => {
        const x = document.querySelector<HTMLProgressElement>('#position')!.value
        return Math.abs(x - 1134) <= 36
      }, undefined, { timeout: 4000 })
      await input.jump(false)
      await snap('plates')
      await expect(count).toHaveText('3/5')
      await landOn(page, '第二只餐盘')
      await input.holdRight()
    }
    await jumpAt(1170)
    await stopAt(1490)
    await expect(goal).toBeHidden()
    await input.holdRight()
    await jumpAt(1610, 1820)
    if (complete) {
      await stopAt(2160)
      await snap('flour')
      await expect(goal).toBeHidden()
      // Strike just before the robot turns at the left edge of its patrol.
      const { left, right } = kitchen.robot
      const legMs = Math.ceil((right - left) * 60 / cupMotion.patrolSpeed) * 1000 / 60
      await waitForTime(page, ms => Math.abs(ms % (2 * legMs) - legMs) < 200)
      await input.punch()
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await snap('stamp')
      await input.holdRight()
      await stopAt(2700)
      await expect(goal).toHaveText('水要来了！', { timeout: 9000 })
      await snap('warning')
      await waitForTime(page, ms => waterPhase(kitchen.water, ms) === 'on')
      await input.holdRight()
      await reach(page, 1500, true)
      await input.release()
      await landOn(page, '地面')
      await expect(count).toHaveText('4/5')
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await input.holdRight()
      await jumpAt(1610, 1820)
    }
    await stopAt(2650)
    await waitForTime(page, ms => waterPhase(kitchen.water, ms) === 'on')
    await snap('stream')
    await waitForTime(page, ms => waterPhase(kitchen.water, ms) === 'off')
    await expect(goal).toBeHidden()
    await input.holdRight()
    await jumpAt(2950, 3160, 3460)
    if (complete) {
      await expect(page.locator('#prize')).toBeVisible()
      await expect(page.locator('#prize')).toContainText('面粉爪印地毯')
      await page.waitForTimeout(600)
      await snap('homecoming')
    } else {
      // Motion was turned off during the moving plate pause above.
      await expect(page.locator('#result')).toBeVisible({ timeout: 2000 })
      await expect(page.locator('#result')).not.toHaveClass(/celebrate/)
    }
    await input.release()
    await expect(page.locator('#result')).toBeVisible()
    await expect(page.locator('#ending')).toBeHidden()
    await expect(page.locator('#stars .earned')).toHaveCount(complete ? 3 : 1)
    await expect(page.locator('#title')).toContainText(complete ? '面粉小画家' : '捣蛋未完成')
    await expect(page.locator('#next')).toHaveText('下一关 · 阳台')
    await snap(complete ? 'kitchen-three' : 'kitchen-one')
    await press(complete ? '#again' : '#next')
    if (!complete) await expect(page.locator('#room')).toHaveAttribute('aria-label', '第三关 · 阳台晾猫日')
    await landOn(page, '地面')
    await expect(count).toHaveText('0/5')
    await expect(page.locator('#mischief')).not.toHaveClass(/done/)
    await page.reload()
    await expect(page.locator('#kitchen')).toBeVisible()
    await expect(page.locator('#balcony')).toBeVisible()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!))).toMatchObject({
      lounge: { bestStars: 2, bestTimeMs: 14000 }, kitchen: { bestStars: complete ? 3 : 1 },
    })
  })
}

test('首次操作后才发声，暂停可静音，减弱动效跟随系统并可切换', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      const root = document.documentElement
      root.dataset.notes = String(Number(root.dataset.notes ?? 0) + 1)
      start.call(this, when)
    }
  })
  await page.goto('./')
  const notes = () => page.locator('html').getAttribute('data-notes')
  await expect(page.locator('#home [data-motion]')).toHaveAttribute('aria-pressed', 'true')
  expect(await notes()).toBeNull()
  await page.locator('#start').click()
  await landOn(page, '地面')
  expect(Number(await notes())).toBeGreaterThan(0)
  await page.locator('#suspend').click()
  await page.locator('#pause [data-mute]').click()
  await page.locator('#pause [data-motion]').click()
  await page.locator('#resume').click()
  const before = await notes()
  const input = await controls(page, hasTouch)
  await input.jump(false)
  await expect(page.locator('#landing')).toBeEmpty()
  await landOn(page, '地面')
  expect(await notes()).toBe(before)
  await page.locator('#back').click()
  await expect(page.locator('#home [data-motion]')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('#home [data-mute]').click()
  expect(Number(await notes())).toBeGreaterThan(Number(before))
})

test('切换猫猫分别起名，刷新、重试和回首页后仍保留', async ({ page, hasTouch }, info) => {
  await page.goto('./')
  const select = async (label: string) => {
    const choice = page.getByRole('radio', { name: label })
    const box = (await choice.boundingBox())!
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48)
    if (hasTouch) await choice.tap()
    else await choice.check()
    await expect(choice).toBeChecked()
  }
  const name = page.getByRole('textbox', { name: '猫猫的名字' })
  await expect(page.getByRole('radio')).toHaveCount(5)
  await expect(page.getByRole('radio', { name: '加菲猫' })).toBeChecked()
  await name.fill('曲奇')
  await select('橘猫')
  await expect(name).toHaveValue('')
  await name.fill('  南瓜  ')
  await select('英短金渐层')
  await expect(name).toHaveValue('')
  await name.fill('蓝莓')
  await select('橘猫')
  await expect(name).toHaveValue('南瓜')
  await select('加菲猫')
  await expect(name).toHaveValue('曲奇')
  await select('暹罗猫')
  await name.fill('一二三四五六七八九')
  await expect(name).toHaveValue('一二三四五六七八')
  await name.fill('奶茶')
  await page.reload()
  await expect(page.getByRole('radio', { name: '暹罗猫' })).toBeChecked()
  await expect(name).toHaveValue('奶茶')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: info.outputPath('cats.png') })
  const start = page.locator('#start')
  if (hasTouch) await start.tap()
  else await start.click()
  await expect(page.locator('#landing')).toHaveText('奶茶已落在地面上')
  await expect(page.locator('#player-name')).toHaveText('奶茶')
  await page.screenshot({ path: info.outputPath('siamese.png') })
  await page.locator('#retry').click()
  await expect(page.locator('#landing')).toHaveText('奶茶已落在地面上')
  await page.locator('#back').click()
  await expect(name).toHaveValue('奶茶')
  await select('英短金渐层')
  await expect(name).toHaveValue('蓝莓')
  await name.fill('   ')
  await start.click()
  await expect(page.locator('#landing')).toHaveText('英短金渐层已落在地面上')
  await expect(page.locator('#player-name')).toHaveText('英短金渐层')
  await page.screenshot({ path: info.outputPath('british.png') })
})

for (const complete of [false, true]) {
  test('阳台晾猫日 · ' + (complete ? '三袜入盆、回档和三星' : '升降衣架、暂停和普通通关'), async ({ page, hasTouch }, info) => {
    test.setTimeout(65000)
    const press = async (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    await page.goto('./?level=3')
    await expect(page.locator('#balcony')).toBeVisible()
    await expect(page.locator('#kitchen')).toBeHidden()
    await press('#balcony')
    await landOn(page, '地面')
    await snap('balcony')
    const input = await controls(page, hasTouch)
    const count = page.locator('#count')
    const socks = page.locator('#socks')
    await expect(page.locator('#goal')).toHaveText('留意衣架的高低')
    const jumpAt = async (...xs: number[]) => {
      for (const x of xs) {
        await reach(page, x)
        await input.jump(true)
      }
    }
    const stopAt = async (x: number) => {
      await reach(page, x)
      await input.release()
    }
    const leap = async (position: number, from: string, to: string) => {
      await stopAt(position)
      await waitForTime(page, ms => {
        const feet = from === 'left' ? 432 : rackHeight(from, ms)
        return feet - rackHeight(to, ms + 550) < 90
      })
      await input.holdRight()
      await input.jump(true)
    }
    const punch = async (n: number) => {
      if (n === 2) await waitForTime(page, ms => rackHeight('middle', ms) < 315)
      await expect(page.locator('#goal')).toBeHidden()
      await input.punch()
      await expect(socks).toHaveText('袜子 ' + n + '/3')
    }
    await input.holdRight()
    await jumpAt(340, 570)
    await landOn(page, '蓝衣架')
    await leap(850, 'blue', 'gold')
    await stopAt(1110)
    await landOn(page, '黄衣架')
    await snap('lifts')
    if (complete) {
      await waitForTime(page, ms => rackHeight('gold', ms) < 350)
      await input.jump(false)
      await expect(count).toHaveText('2/5')
      await landOn(page, '黄衣架')
    } else {
      await press('#suspend')
      const time = await page.locator('#time').textContent()
      await page.waitForTimeout(1100)
      await expect(page.locator('#time')).toHaveText(time!)
      await press('#resume')
    }
    await input.holdRight()
    await jumpAt(1180)
    await stopAt(1490)
    await expect(page.locator('#goal')).toBeHidden()
    const cross = async (collect: boolean) => {
      await input.holdRight()
      await jumpAt(1590, 1810)
      if (collect) {
        await stopAt(2010)
        await snap('socks')
        await punch(1)
        await input.holdRight()
      }
      await leap(2085, 'left', 'middle')
      await stopAt(2300)
      await landOn(page, '花盆上方的衣架')
      if (collect) await punch(2)
      await input.holdRight()
      await jumpAt(2380)
      await stopAt(2690)
      await landOn(page, '右花架')
      if (collect) {
        await input.holdLeft()
        await reach(page, 2645, true)
        await input.release(true)
        await punch(3)
        await snap('pot')
      }
      await input.holdRight()
    }
    await cross(complete)
    if (complete) {
      await reach(page, 3030)
      await reach(page, 1480, true)
      await input.release()
      await landOn(page, '地面')
      await expect(count).toHaveText('4/5')
      await expect(socks).toHaveText('袜子 3/3')
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await cross(false)
    }
    await jumpAt(2970)
    await landOn(page, '绿衣架')
    await leap(3230, 'green', 'red')
    await stopAt(3490)
    await landOn(page, '红衣架')
    if (complete) await expect(count).toHaveText('5/5')
    await snap('window')
    await input.holdRight()
    await jumpAt(3540)
    await expect(page.locator('#ending')).toBeVisible()
    await input.release()
    if (complete) {
      await expect(page.locator('#prize')).toBeVisible()
      await page.waitForTimeout(650)
    } else await page.waitForTimeout(1450)
    await snap('homecoming')
    await expect(page.locator('#result')).toBeVisible()
    await expect(page.locator('#ending')).toBeHidden()
    await expect(page.locator('#stars .earned')).toHaveCount(complete ? 3 : 1)
    await expect(page.locator('#title')).toContainText(complete ? '袜子种植家' : '捣蛋未完成')
    await expect(page.locator('#next')).toHaveText('下一关 · 花园')
    await snap(complete ? 'balcony-three' : 'balcony-one')
    if (!complete) {
      await press('#next')
      await expect(page.locator('#room')).toHaveAccessibleName('第四关 · 纸箱花园')
      await expect(socks).toBeHidden()
      await landOn(page, '地面')
      return
    }
    await press('#again')
    await landOn(page, '地面')
    await expect(socks).toHaveText('袜子 0/3')
    await expect(count).toHaveText('0/5')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!))).toMatchObject({
      version: 1, balcony: { bestStars: complete ? 3 : 1 },
    })
    await press('#back')
    await expect(page.locator('#garden')).toBeVisible()
  })
}

for (const complete of [false, true]) {
  test('纸箱花园 · ' + (complete ? '拍球追一圈三星' : '躲进四只箱子一星'), async ({ page, hasTouch }, info) => {
    test.setTimeout(65000)
    const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    await page.goto('./?level=4')
    await expect(page.locator('#balcony')).toBeHidden()
    await press('#garden')
    await landOn(page, '地面')
    const input = await controls(page, hasTouch)
    const count = page.locator('#count')
    const paw = page.locator('#mischief')
    const runTo = async (x: number, jumpAt?: number) => {
      await input.holdRight()
      if (jumpAt) {
        await reach(page, jumpAt)
        await input.jump(true)
      }
      await reach(page, x)
      await input.release()
    }
    const hide = async (x: number, jumpAt?: number) => {
      await runTo(x, jumpAt)
      await input.hide()
      await onWatch(page)
      await expect(page.locator('#room')).toHaveClass(/flat/)
      if (x === 730) await snap('box')
      await nextNap(page)
      await input.stand()
    }
    await snap('garden')
    // Touch target measurements and screenshots can consume the opening nap.
    await runTo(400)
    await onWatch(page)
    await nextNap(page)
    if (!complete) {
      await runTo(730)
      await expect(page.locator('#goal')).toHaveText('纸箱能藏身')
      await landOn(page, '地面')
      await expect(page.locator('#position')).toHaveJSProperty('value', 280)
      await expect(count).toHaveText('1/5')
      await press('#retry')
      await landOn(page, '地面')
      await expect(count).toHaveText('0/5')
    }
    await hide(730)
    await hide(1210, complete ? 844 : undefined)
    await runTo(1755)
    await expect(count).toHaveText(complete ? '3/5' : '2/5')
    await expect(page.locator('#goal')).toBeHidden()
    await snap('yarn')
    if (complete) {
      await input.punch()
      await runTo(2320)
      await snap('chase')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await expect(page.locator('#pause')).toBeVisible()
      const time = await page.locator('#time').textContent()
      await page.waitForTimeout(3300)
      await expect(page.locator('#time')).toHaveText(time!)
      await expect(paw).not.toHaveClass(/done/)
      await press('#resume')
      await expect(paw).toHaveClass(/done/)
      await runTo(2910)
      await input.holdRight()
      await input.jump(true)
      await reach(page, 3180)
      await reach(page, 1680, true)
      await input.release()
      await landOn(page, '地面')
      await expect(paw).toHaveClass(/done/)
      await expect(count).toHaveText('4/5')
      // The full 1240 px return takes over four seconds of physics time.
      // Check the fourth fish on the way back instead of racing one five-second wait.
      await runTo(2450)
      await expect(count).toHaveText('4/5')
    } else {
      await runTo(1880)
      await onWatch(page)
      await nextNap(page)
      await hide(2140)
      await hide(2620)
    }
    await runTo(2910)
    await input.holdRight()
    await input.jump(true)
    await landOn(page, '树桩')
    await reach(page, 3140)
    await input.jump(true)
    await landOn(page, '小树桩')
    await reach(page, 3500)
    await input.jump(true)
    await expect(page.locator('#ending')).toBeVisible()
    await input.release()
    if (complete) {
      await expect(page.locator('#prize')).toBeVisible()
      await page.waitForTimeout(650)
    } else await page.waitForTimeout(1450)
    await snap('homecoming')
    await expect(page.locator('#result')).toBeVisible()
    await expect(page.locator('#ending')).toBeHidden()
    await expect(page.locator('#stars .earned')).toHaveCount(complete ? 3 : 1)
    await expect(page.locator('#title')).toContainText(complete ? '毛线驯犬师' : '捣蛋未完成')
    await expect(page.locator('#next')).toHaveText('下一关 · 便利店')
    await expect(page.locator('#discoveries')).toContainText('监控死角')
    await snap(complete ? 'garden-three' : 'garden-one')
    await press(complete ? '#again' : '#next')
    await expect(page.locator('#room')).toHaveAttribute('aria-label', complete ? '第四关 · 纸箱花园' : '第五关 · 夜间便利店')
    await landOn(page, '地面')
    await expect(count).toHaveText('0/5')
    await expect(paw).not.toHaveClass(/done/)
    await page.goto('./')
    await expect(page.locator('#start')).toBeVisible()
    await expect(page.locator('#garden')).toBeHidden()
    await expect(page.locator('#store')).toBeVisible()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!))).toMatchObject({
      version: 1, garden: { bestStars: complete ? 3 : 1 },
    })
  })
}

test('纸箱花园 · 藏好后失焦，继续时留在箱内直到再次操作', async ({ page, hasTouch }) => {
  await page.goto('./?level=4')
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await press('#garden')
  await landOn(page, '地面')
  const input = await controls(page, hasTouch)
  await input.holdRight()
  await reach(page, 400)
  await input.release()
  await onWatch(page)
  await nextNap(page)
  await input.holdRight()
  await reach(page, 710)
  await input.release()
  await input.hide()
  await onWatch(page)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await input.stand()
  await press('#resume')
  await nextNap(page)
  await expect(page.locator('#room')).toHaveClass(/flat/)
  await input.holdRight()
  await reach(page, 830)
  await input.release()
  await expect(page.locator('#room')).not.toHaveClass(/flat/)
})

for (const scenario of ['感应门和普通结局', '扫描猫尾、回档和三星', '五关全能赛完赛、分享、历史与复仇']) {
  const complete = scenario === '扫描猫尾、回档和三星'
  const cup = scenario.startsWith('五关')
  test('夜间便利店 · ' + scenario, async ({ page, hasTouch }, info) => {
    test.setTimeout(55000)
    const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    if (!complete) await page.emulateMedia({ reducedMotion: 'reduce' })
    const fullSet = complete && hasTouch
    const prior = fullSet ? Object.fromEntries(['lounge', 'kitchen', 'balcony', 'garden']
      .map(id => [id, { bestStars: 3, bestTimeMs: 18000 }])) : {}
    if (cup) {
      await page.goto(cupUrl)
      await press('#accept')
      await landOn(page, '地面')
      await press('#back')
      await expect(page.locator('#start')).toBeVisible()
      // Start with four recorded stages, then play the entire fifth stage.
      await page.evaluate(() => {
        const key = 'meowventure.challenges.v2'
        const saved = JSON.parse(localStorage.getItem(key)!)
        saved.resume.done = Array(4).fill({ stars: 1, ms: 80000, falls: 2 })
        localStorage.setItem(key, JSON.stringify(saved))
      })
      await waitForHomeMusic(page)
      await page.reload()
      await press('#open-center')
      await press('#continue-cup')
    } else {
      await page.goto('./?level=5')
      await expect(page.locator('#store')).toBeVisible()
      await expect(page.locator('#garden')).toBeHidden()
      if (fullSet) {
        await page.evaluate(records => localStorage.setItem('meowventure.save.v1',
          JSON.stringify({ version: 1, ...records })), prior)
        await page.reload()
      }
      await press('#store')
    }
    const input = await controls(page, hasTouch)
    const count = page.locator('#count')
    const paw = page.locator('#mischief')
    const goal = page.locator('#goal')
    const jumpAt = async (x: number, surface: string) => {
      await reach(page, x)
      await input.jump(true)
      await landOn(page, surface)
    }
    await landOn(page, '地面')
    await expect(goal).toBeHidden()
    await snap('store')
    await input.holdRight()
    await jumpAt(380, '牛奶箱')
    await jumpAt(610, '零食架')
    await reach(page, 915)
    if (complete) {
      await input.release()
      await input.jump(false)
      await expect(count).toHaveText('2/5')
      await landOn(page, '零食架')
      await input.holdRight()
    }
    await reach(page, 1285)
    await input.crawl()
    await reach(page, 1420)
    await input.stand()
    await expect(page.locator('#room')).toHaveClass(/flat/)
    await reach(page, 1850)
    await input.release()
    await expect(page.locator('#room')).not.toHaveClass(/flat/)
    await expect(goal).toBeHidden()
    await snap('door')
    await input.holdRight()
    await input.crawl()
    await reach(page, 2105)
    await expect(goal).toBeHidden()
    await input.stand()
    await reach(page, 2320)
    await jumpAt(2370, '收银台')
    await reach(page, 2700)
    await input.release()
    await expect(goal).toBeHidden()
    await snap('register')
    if (complete) {
      await input.punch()
      const scanStart = await page.locator('#time').getAttribute('datetime')
      await expect(page.locator('#time')).not.toHaveAttribute('datetime', scanStart!)
      await expect(goal).toBeHidden()
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await expect(page.locator('#pause')).toBeVisible()
      await page.waitForTimeout(850)
      await expect(paw).not.toHaveClass(/done/)
      await press('#resume')
      await expect(paw).toHaveClass(/done/)
      await snap('receipt')
      await input.holdRight()
      await reach(page, 2990)
      await reach(page, 290, true)
      await input.release()
      await landOn(page, '地面')
      await expect(count).toHaveText('4/5')
      await expect(paw).toHaveClass(/done/)
      await expect(page.locator('#position')).toHaveJSProperty('value', 280)
      await input.holdRight()
      await jumpAt(380, '牛奶箱')
      await jumpAt(610, '零食架')
      await reach(page, 1285)
      await input.crawl()
      await reach(page, 1420)
      await input.stand()
      await reach(page, 1850)
      await jumpAt(2370, '收银台')
    } else await input.holdRight()
    await reach(page, 2910)
    await input.release()
    await snap('crossing')
    await input.holdRight()
    await jumpAt(2975, '果汁箱')
    await jumpAt(3340, '罐头架')
    await expect(page.locator(cup ? '#result' : '#ending')).toBeVisible()
    await input.release()
    if (!cup) {
      await expect(page.locator('#result')).toBeHidden()
      await expect(page.locator('#epilogue')).toContainText('纸箱')
      if (complete) {
        await expect(page.locator('#prize')).toBeVisible()
        await expect(page.locator('#prize')).toContainText('无限罐头猫碗')
        if (fullSet) await expect(page.locator('#prize')).toContainText('黄金小鱼干项圈')
        await page.waitForTimeout(fullSet ? 1900 : 1300)
      } else await expect(page.locator('#ending')).toHaveClass(/still/)
      await snap('ending')
      await press('#score')
    }
    await expect(page.locator('#result')).toBeVisible()
    if (cup) {
      await expect(page.locator('#ending')).toBeHidden()
      await expect(page.locator('#standings tr')).toHaveCount(7)
      await expect(page.locator('#best')).toHaveText('好友领先')
      await snap('cup-result')
      await press('#challenge')
      const link = new URL(await page.locator('#share-link').inputValue())
      const invite = readInvite(link.searchParams)!
      expect(invite.scores).toHaveLength(5)
      expect(invite.reply).toBe('1111111111111111')
      await snap('cup-share')
      await press('#close-share')
      await press('#home-again')
      await press('#open-center')
      await expect(page.locator('#continue-cup')).toBeHidden()
      await expect(page.locator('#stats')).toContainText('1 场 · 0 胜')
      await expect(page.locator('#history')).toContainText('奶糖')
      await expect(page.locator('#rematch')).toHaveText('复仇')
      await snap('cup-history')
      await press('#reshare')
      await expect(page.locator('#share-link')).toHaveValue(link.href)
      await press('#close-share')
      await press('#rematch')
      await expect(page.locator('#target')).toContainText('第 1/5 关')
      await expect(page.locator('#room')).toHaveAttribute('aria-label', /第一关/)
      expect(await page.evaluate(() => localStorage.getItem('meowventure.save.v1'))).toBeNull()
      return
    }
    await expect(page.locator('#stars .earned')).toHaveCount(complete ? 3 : 1)
    await expect(page.locator('#title')).toContainText(complete ? '尾巴收银员' : '捣蛋未完成')
    await expect(page.locator('#summary')).toContainText(complete ? '5/5' : '4/5')
    await expect(page.locator('#next')).toHaveText('下一关 · 快递大逃亡')
    await snap(complete ? 'store-three' : 'store-one')
    if (fullSet) {
      await press('#next')
      await landOn(page, '仓库地面')
      await expect(count).toHaveText('0/10')
    } else {
      await press('#again')
      await landOn(page, '地面')
      await expect(count).toHaveText('0/5')
      await expect(paw).not.toHaveClass(/done/)
    }
    await page.goto('./')
    await expect(page.locator('#start')).toBeVisible()
    if (fullSet) {
      await press('#open-career')
      await expect(page.locator('#career-note')).toContainText('鱼干 5 · 纪念品 6/6')
    } else await expect(page.locator('#store')).toBeHidden()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!))).toEqual({
      ...prior,
      archive: expect.objectContaining({ balance: complete ? 5 : 4, pranks: [...Object.keys(prior), ...(complete ? ['store'] : [])] }),
      version: 1, store: { bestStars: complete ? 3 : 1, bestTimeMs: expect.any(Number) },
    })
  })
}

test('夜间便利店 · 五关解锁后小屏手动横屏仍能选关', async ({ page, hasTouch }, info) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    const best = { bestStars: 1, bestTimeMs: 22000 }
    localStorage.setItem('meowventure.save.v1', JSON.stringify({
      version: 1, lounge: best, kitchen: best, balcony: best, garden: best,
    }))
  })
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await press('#rotate')
  await expect(page.locator('#store')).toBeVisible()
  await page.screenshot({ path: info.outputPath('all-levels.png') })
  const buttons = page.locator('#home button:visible, #restore:visible')
  await expect(buttons).toHaveCount(13)
  const boxes = await buttons.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()))
  for (const [i, a] of boxes.entries()) {
    expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(48)
    for (const b of boxes.slice(i + 1)) {
      expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)
    }
  }
  await press('#open-career')
  await expect(page.locator('#case-list button:enabled')).toHaveCount(5)
  await expect(page.locator('#case-list button').last()).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: info.outputPath('career-rotated.png') })
  await press('#open-archive')
  await expect(page.locator('#file-list button').last()).toBeInViewport({ ratio: 1 })
  await press('#show-medals')
  await expect(page.locator('#medals > div').last()).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: info.outputPath('medals-rotated.png') })
  await press('#to-map')
  await press('#close-career')
  await press('#store')
  await landOn(page, '地面')
  await expect(page.locator('#room')).toHaveAttribute('aria-label', '第五关 · 夜间便利店')
  await press('#back')
  for (let i = 0; i < 3; i++) await press('#stocking')
  await landOn(page, '雪地')
  await page.screenshot({ path: info.outputPath('christmas-rotated.png') })
})

test('背景音乐按手势解锁循环，并在暂停、静音和返回首页时正确启停', async ({ page, hasTouch }, info) => {
  const press = async (selector: string) => {
    const button = page.locator(selector)
    if (hasTouch) await button.tap()
    else await button.click()
  }
  const audioResponses = new Map<string, number>()
  page.on('response', response => {
    const name = response.url().split('/').pop()
    if (name?.endsWith('.m4a')) audioResponses.set(name, response.status())
  })
  await page.addInitScript(() => {
    const startOsc = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      const root = document.documentElement
      root.dataset.notes = String(Number(root.dataset.notes ?? 0) + 1)
      startOsc.call(this, when)
    }
    const startSample = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      const root = document.documentElement
      root.dataset.samples = String(Number(root.dataset.samples ?? 0) + 1)
      startSample.call(this, when, offset, duration)
    }
    const stopSample = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.stop = function (when) {
      const root = document.documentElement
      root.dataset.sampleStops = String(Number(root.dataset.sampleStops ?? 0) + 1)
      stopSample.call(this, when)
    }
  })
  await page.goto('./')
  const countNotes = async () => Number(await page.locator('html').getAttribute('data-notes') ?? 0)
  const countSamples = async () => Number(await page.locator('html').getAttribute('data-samples') ?? 0)
  const countSampleStops = async () => Number(await page.locator('html').getAttribute('data-sample-stops') ?? 0)

  await expect(page.locator('#start')).toBeVisible()
  expect(await page.locator('html').getAttribute('data-notes')).toBeNull()
  expect(await page.locator('html').getAttribute('data-samples')).toBeNull()
  expect(audioResponses.size).toBe(0)

  await press('#start')
  await landOn(page, '地面')
  const enteredNotes = await countNotes()
  expect(enteredNotes).toBeGreaterThan(0)
  await expect.poll(() => audioResponses.get('lounge.m4a')).toBe(200)
  await expect.poll(async () => (await countSamples()) > 0 || (await countNotes()) > enteredNotes).toBe(true)
  const usingSamples = (await countSamples()) > 0

  // Pausing stops BGM immediately (and keeps both modes silent while paused).
  const stopsBeforePause = await countSampleStops()
  await press('#suspend')
  await expect(page.locator('#resume')).toBeVisible()
  if (usingSamples) {
    expect(await countSampleStops()).toBeGreaterThan(stopsBeforePause)
  }
  const pausedNotes = await countNotes()
  const pausedSamples = await countSamples()
  await page.waitForTimeout(350)
  expect(await countNotes()).toBe(pausedNotes)
  expect(await countSamples()).toBe(pausedSamples)

  // Resuming continues BGM (from saved offset in sample mode, or next step in synth mode).
  await press('#resume')
  if (usingSamples) {
    await expect.poll(countSamples).toBeGreaterThan(pausedSamples)
  } else {
    await page.waitForTimeout(350)
    expect(await countNotes()).toBeGreaterThan(pausedNotes)
  }

  // Muting in pause prevents BGM even after resume.
  await press('#suspend')
  await press('#pause [data-mute]')
  await expect(page.locator('#pause [data-mute]')).toHaveAttribute('aria-pressed', 'true')
  await press('#resume')
  const mutedNotes = await countNotes()
  const mutedSamples = await countSamples()
  await page.waitForTimeout(350)
  expect(await countNotes()).toBe(mutedNotes)
  expect(await countSamples()).toBe(mutedSamples)

  // Returning home and unmuting resumes the home track.
  await press('#back')
  await expect(page.locator('#start')).toBeVisible()
  expect(await countNotes()).toBe(mutedNotes)
  expect(await countSamples()).toBe(mutedSamples)
  await press('#home [data-mute]')
  await expect(page.locator('#home [data-mute]')).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => audioResponses.get('home.m4a')).toBe(200)
  if (usingSamples) {
    await expect.poll(countSamples).toBeGreaterThan(mutedSamples)
  } else {
    const unmutedNotes = await countNotes()
    expect(unmutedNotes).toBeGreaterThan(mutedNotes)
    await page.waitForTimeout(600)
    expect(await countNotes()).toBeGreaterThan(unmutedNotes)
  }

  const path = info.outputPath('music-home.png')
  await page.screenshot({ path })
  await info.attach('music-home', { path, contentType: 'image/png' })
})

test('触屏防误放大与缩放还原', async ({ page, hasTouch }) => {
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await expect(page.locator('#start')).toBeVisible()

  const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute('content')
  expect(viewportMeta).toContain('maximum-scale=1')
  expect(viewportMeta).toContain('minimum-scale=1')
  expect(viewportMeta).toContain('user-scalable=no')

  const initialTouchActions = await page.evaluate(() => ({
    html: getComputedStyle(document.documentElement).touchAction,
    body: getComputedStyle(document.body).touchAction,
    game: getComputedStyle(document.querySelector('#game')!).touchAction,
    catName: getComputedStyle(document.querySelector('#cat-name')!).touchAction,
  }))
  expect(initialTouchActions).toEqual({
    html: 'none',
    body: 'none',
    game: 'none',
    catName: 'manipulation',
  })

  await press('#start')
  await landOn(page, '地面')

  const roomTouchActions = await page.evaluate(() => ({
    room: getComputedStyle(document.querySelector('#room')!).touchAction,
    left: getComputedStyle(document.querySelector('#pad [data-action="left"]')!).touchAction,
  }))
  expect(roomTouchActions).toEqual({ room: 'none', left: 'none' })

  if (hasTouch) {
    const input = await controls(page, true)
    await input.holdRight()
    await reach(page, 260)
    await input.release()

    const leftBtn = page.getByRole('button', { name: '向左' })
    const leftBox = (await leftBtn.boundingBox())!
    const jumpBox = (await page.getByRole('button', { name: '跳跃' }).boundingBox())!
    const leftPoint = { id: 10, x: leftBox.x + leftBox.width / 2, y: leftBox.y + leftBox.height / 2 }
    const jumpPoint = { id: 11, x: jumpBox.x + jumpBox.width / 2, y: jumpBox.y + jumpBox.height / 2 }

    await page.touchscreen.tap(leftPoint.x, leftPoint.y)
    await page.touchscreen.tap(leftPoint.x, leftPoint.y)
    await page.touchscreen.tap(12, 195)
    await page.touchscreen.tap(12, 195)

    const beforeLeft = await page.locator('#position').evaluate(el => (el as HTMLProgressElement).value)
    const session = await page.context().newCDPSession(page)
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [leftPoint, jumpPoint] })
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ ...leftPoint, x: leftPoint.x - 14 }, jumpPoint],
    })
    await page.waitForTimeout(220)
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

    const afterLeft = await page.locator('#position').evaluate(el => (el as HTMLProgressElement).value)
    expect(afterLeft).toBeLessThan(beforeLeft)
    await expect(page.locator('#pad .pressed')).toHaveCount(0)
    const scale = await page.evaluate(() => window.visualViewport?.scale ?? 1)
    expect(scale).toBe(1)
  }

  const normalPrevented = await page.evaluate(() => {
    const start = new Event('gesturestart', { cancelable: true })
    document.dispatchEvent(start)
    const change = new Event('gesturechange', { cancelable: true }) as Event & { scale: number }
    change.scale = 1.2
    document.dispatchEvent(change)
    return { start: start.defaultPrevented, change: change.defaultPrevented }
  })
  expect(normalPrevented).toEqual({ start: true, change: true })

  const zoomedChecks = await page.evaluate(() => {
    const vv = window.visualViewport!
    Object.defineProperty(vv, 'scale', { configurable: true, value: 1.5 })
    vv.dispatchEvent(new Event('resize'))
    const zoomedClass = document.documentElement.classList.contains('zoomed')
    const roomTouchAction = getComputedStyle(document.querySelector('#room')!).touchAction
    const pinchOut = new Event('gesturechange', { cancelable: true }) as Event & { scale: number }
    pinchOut.scale = 0.8
    document.dispatchEvent(pinchOut)
    const pinchIn = new Event('gesturechange', { cancelable: true }) as Event & { scale: number }
    pinchIn.scale = 1.2
    document.dispatchEvent(pinchIn)
    Reflect.deleteProperty(vv, 'scale')
    vv.dispatchEvent(new Event('resize'))
    return {
      zoomedClass,
      roomTouchAction,
      pinchOutPrevented: pinchOut.defaultPrevented,
      pinchInPrevented: pinchIn.defaultPrevented,
      restoredClass: document.documentElement.classList.contains('zoomed'),
      restoredTouchAction: getComputedStyle(document.querySelector('#room')!).touchAction,
    }
  })
  expect(zoomedChecks).toEqual({
    zoomedClass: true,
    roomTouchAction: 'pinch-zoom',
    pinchOutPrevented: false,
    pinchInPrevented: true,
    restoredClass: false,
    restoredTouchAction: 'none',
  })

  await press('#retry')
  await landOn(page, '地面')
  await press('#back')
  await expect(page.locator('#start')).toBeVisible()
})

test('静止舔毛、失误尴尬张望与连续三次失误出现围观猫', async ({ page, hasTouch }, info) => {
  test.setTimeout(50000)
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
  await page.goto('./')
  await press('#start')
  const room = page.locator('#room')
  const landing = page.locator('#landing')
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await expect(room).toHaveAttribute('data-mood', 'idle')
  await expect(room).toHaveAttribute('data-mood', 'grooming', { timeout: 9000 })
  await snap('groom')

  const input = await controls(page, hasTouch)
  await input.jump(false)
  await expect(room).toHaveAttribute('data-mood', 'idle')
  await landOn(page, '地面')

  await page.evaluate(() => localStorage.setItem('meowventure.save.v1', JSON.stringify({
    version: 1, lounge: { bestStars: 1, bestTimeMs: 18000 },
  })))
  await page.reload()
  await press('#kitchen')
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await expect(room).toHaveAttribute('data-visitors', '0')

  const fallIntoSink = async (waitForVisitors = false) => {
    await input.holdRight()
    await reach(page, 340)
    await input.jump(true)
    if (waitForVisitors) await expect(room).toHaveAttribute('data-visitors', '1', { timeout: 6000 })
    else await expect(room).toHaveAttribute('data-mood', 'embarrassed', { timeout: 6000 })
    await input.release()
    await expect(landing).toHaveText('加菲猫已落在地面上')
  }

  await fallIntoSink()
  await snap('embarrassed')

  await input.holdRight()
  await expect(room).toHaveAttribute('data-mood', 'idle')
  await input.release()

  await fallIntoSink()
  await fallIntoSink(true)
  await snap('visitors')

  await press('#retry')
  await expect(landing).toHaveText('加菲猫已落在地面上')
  await expect(room).toHaveAttribute('data-visitors', '0')
})

async function monitorOutput(page: Page) {
  await page.addInitScript(() => {
    // Tap the first gain (the page master output), without replacing its speaker connection.
    const createGain = AudioContext.prototype.createGain
    AudioContext.prototype.createGain = function () {
      const output = createGain.call(this)
      const analyser = this.createAnalyser()
      output.connect(analyser)
      const samples = new Float32Array(analyser.fftSize)
      Object.assign(window, { hasSignal: () => {
        analyser.getFloatTimeDomainData(samples)
        return samples.some(value => Math.abs(value) > 0.001)
      } })
      AudioContext.prototype.createGain = createGain
      return output
    }
  })
  return () => page.evaluate(() => Boolean(Reflect.get(window, 'hasSignal')?.()))
}

test('手柄触摸或键盘输入在没有 click 时也能恢复被挂起的音频', async ({ page, hasTouch }) => {
  const press = (selector: string) => hasTouch ? page.locator(selector).tap() : page.locator(selector).click()
  const hasSignal = await monitorOutput(page)
  await page.addInitScript(() => {
    // Model the Safari API while keeping the browser's real Web Audio graph.
    Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } })
    const NativeContext = window.AudioContext
    window.AudioContext = class extends NativeContext {
      constructor() {
        super()
        Object.assign(window, { gameAudio: this })
      }
    }
    document.addEventListener('click', event => {
      if (event.target instanceof Element && event.target.closest('#pad')) event.stopImmediatePropagation()
    }, true)
  })
  await page.goto('./')
  await press('#start')
  await landOn(page, '地面')
  const sessionType = () => page.evaluate(() => Reflect.get(navigator, 'audioSession').type)
  const audioState = () => page.evaluate(() => Reflect.get(window, 'gameAudio').state)
  await expect.poll(audioState).toBe('running')
  await page.evaluate(() => Reflect.get(window, 'gameAudio').suspend())
  expect(await audioState()).toBe('suspended')
  if (hasTouch) await page.locator('[data-action="jump"]').tap()
  else await page.keyboard.press('Space')
  await expect.poll(audioState).toBe('running')
  expect(await sessionType()).toBe('playback')
  await press('#suspend')
  await press('#pause [data-mute]')
  expect(await sessionType()).toBe('auto')
  await expect.poll(hasSignal).toBe(false)
  // While paused the unmute cue is the only sound.
  await press('#pause [data-mute]')
  expect(await sessionType()).toBe('playback')
  await expect.poll(hasSignal, { intervals: [20] }).toBe(true)
})

test('首页点击名字框后，即使音频会话只读也能输出配乐', async ({ page, hasTouch }) => {
  const hasSignal = await monitorOutput(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'audioSession', { value: Object.freeze({ type: 'auto' }) })
  })
  await page.goto('/')
  const music = page.waitForResponse(response => response.url().endsWith('/audio/home.m4a'))
  if (hasTouch) await page.locator('#cat-name').tap()
  else await page.locator('#cat-name').click()
  expect((await music).ok()).toBe(true)
  await expect.poll(hasSignal, { timeout: 10000 }).toBe(true)
})

if (process.env.E2E_SYNC === '1') test('V3 自动同步 · 两台设备完赛、重进收件与手动回邀去重', async ({ page, browser, hasTouch }, info) => {
  test.setTimeout(100000)
  await page.goto('./')
  await page.locator('#cat-name').fill('奶糖')
  await page.locator('#open-center').click()
  await page.locator('#single').click()
  await finishLounge(page, await controls(page, hasTouch))
  await page.locator('#challenge').click()
  await expect(page.locator('#share-status')).toContainText('7 天')
  const link = await page.locator('#share-link').inputValue()
  expect(link).toContain('challenge=v3.')
  await checkPoster(page, info.outputPath('invite-poster.png'))
  await page.screenshot({ path: info.outputPath('share-v3.png') })
  const guest = await browser.newPage({ viewport: page.viewportSize(), hasTouch, isMobile: hasTouch })
  const errors: string[] = []
  guest.on('pageerror', e => errors.push(e.message))
  guest.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await guest.goto(link)
  await guest.locator('#cat-name').fill('布丁')
  await expect(guest.locator('#return-choice')).toBeVisible()
  await guest.locator('#accept').click()
  await finishLounge(guest, await controls(guest, hasTouch))
  await expect(guest.locator('#reply-status')).toHaveText('战绩已同步')
  await guest.locator('#challenge').click()
  await expect(guest.locator('#share-status')).toContainText('7 天')
  const reply = await guest.locator('#share-link').inputValue()
  expect(errors).toEqual([])
  await guest.close()
  await page.reload()
  await expect(page.locator('#open-center')).toContainText('新战报')
  await page.reload()
  await expect(page.locator('#open-center')).toContainText('新战报')
  await page.locator('#open-center').click()
  await expect(page.locator('#duel-list option')).toContainText('奶糖 对 布丁')
  await expect(page.locator('#stats')).toContainText('1 场')
  await page.screenshot({ path: info.outputPath('history-v3.png') })
  await waitForHomeMusic(page)
  await page.goto(reply)
  await page.locator('#decline').click()
  await expect(page.locator('#stats')).toContainText('1 场')
  expect(await page.evaluate(() => localStorage.getItem('meowventure.save.v1'))).toBeNull()
})

if (process.env.E2E_SYNC === '1') test('V3 自动同步 · 仅回传成绩，断线刷新后补发且不泄露姓名', async ({ page, hasTouch, request, baseURL }) => {
  test.setTimeout(60000)
  const id = randomId(16)
  const headers = { Origin: baseURL!, Authorization: 'Bearer ' + randomId(32) }
  const api = '/api/challenges'
  const open = await request.post(api, { headers, data: { action: 'open', mode: 'lounge', id } })
  expect(open.ok()).toBe(true)
  await page.goto(`./?challenge=v3.lounge.${id}..3-12000-0&cat=orange&name=奶糖`)
  await page.locator('#cat-name').fill('布丁')
  await page.locator('#hide-player').check()
  await page.locator('#accept').click()
  // Simulate a disconnected API behind a static host serving an HTML fallback.
  await page.route('**/api/challenges', route => route.fulfill({ contentType: 'text/html', body: '<html></html>' }))
  await finishLounge(page, await controls(page, hasTouch))
  await expect(page.locator('#reply-status')).toContainText('同步暂不可用')
  const pending = await page.evaluate(() => localStorage.getItem('meowventure.sync.v3'))
  expect(pending).toContain('"action":"reply"')
  expect(pending).not.toContain('布丁')
  await page.unroute('**/api/challenges')
  const retry = page.waitForResponse(r => r.url().endsWith(api))
  await page.reload()
  expect((await retry).ok()).toBe(true)
  const inbox = await request.post(api, { headers, data: { action: 'inbox', after: 0 } })
  const { items } = await inbox.json()
  expect(items).toHaveLength(1)
  expect(items[0].result.by).toBeUndefined()
  expect(items[0].result.reply).toBe(id)
  await page.locator('#open-center').click()
  await expect(page.locator('#stats')).toContainText('1 场')
  await expect(page.locator('#duels')).toBeHidden()
})

async function checkPoster(page: Page, path: string) {
  const downloaded = page.waitForEvent('download')
  await page.locator('#save-poster').click()
  await (await downloaded).saveAs(path)
  const { data, width, height } = PNG.sync.read(readFileSync(path))
  const decoded = jsQR(new Uint8ClampedArray(data), width, height)
  expect(decoded?.data).toBe(await page.locator('#share-link').inputValue())
}

test('好友挑战 · 接受邀请、重试、比成绩和回敬，不解锁普通关卡', async ({ page, hasTouch }, info) => {
  test.setTimeout(60000)
  const press = (selector: string) => hasTouch ? page.locator(selector).tap() : page.locator(selector).click()
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async ({ url }: ShareData) => {
      document.body.dataset.shared = url
    } })
  })
  await page.goto('./?challenge=v1.lounge.1.60000')
  await expect(page.locator('#invite-level')).toContainText('第一关')
  await page.screenshot({ path: info.outputPath('invite.png') })
  await press('#accept')
  await press('#retry')
  await expect(page.locator('#target')).toContainText('01:00.000')
  await finishLounge(page, await controls(page, hasTouch))
  await expect(page.locator('#best')).toHaveText('挑战成功！')
  await expect(page.locator('#discoveries')).toBeHidden()
  await expect(page.locator('#next')).toBeHidden()
  await page.screenshot({ path: info.outputPath('duel.png') })
  await press('#challenge')
  const link = await page.locator('#share-link').inputValue()
  expect(readInvite(new URL(link).searchParams)).toMatchObject({ mode: 'lounge', by: { cat: 'exotic' } })
  expect(link).not.toBe(page.url())
  await checkPoster(page, info.outputPath('poster.png'))
  await press('#send-link')
  await expect(page.locator('body')).toHaveAttribute('data-shared', link)
  await press('#anonymous')
  const anonymous = new URL(await page.locator('#share-link').inputValue())
  expect(anonymous.searchParams.has('name')).toBe(false)
  expect(anonymous.searchParams.has('cat')).toBe(false)
  await checkPoster(page, info.outputPath('anonymous.png'))
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await press('#copy-link')
  await expect(page.locator('#share-status')).toContainText('手动复制')
  await page.screenshot({ path: info.outputPath('share.png') })
  await press('#close-share')
  await press('#again')
  await expect(page.locator('#target')).toBeVisible()
  await press('#back')
  await expect(page.locator('#start')).toBeVisible()
  await expect(page.locator('#kitchen')).toBeHidden()
  expect(new URL(page.url()).search).toBe('')
  expect(await page.evaluate(() => localStorage.getItem('meowventure.save.v1'))).toBeNull()
})

test('好友挑战 · 无效链接可退出，未解锁也能应战第五关', async ({ page }) => {
  await page.goto('./?challenge=v2.store.3.55555')
  await expect(page.locator('#accept')).toBeHidden()
  await page.locator('#decline').click()
  await expect(page.locator('#store')).toBeHidden()
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./?challenge=v1.store.3.55555')
  await page.locator('#rotate').click()
  await expect(page.locator('#invite')).toBeInViewport({ ratio: 1 })
  const restore = (await page.locator('#restore').boundingBox())!
  const invite = (await page.locator('#invite').boundingBox())!
  expect(restore.y + restore.height).toBeLessThanOrEqual(invite.y)
  await page.locator('#accept').click()
  await expect(page.locator('#room')).toHaveAttribute('aria-label', /第五关/)
  await page.locator('#back').click()
  await page.locator('#start').click()
  await expect(page.locator('#target')).toBeHidden()
})

// Returning from a race starts a new audio fetch. Let it finish before
// navigating so the browser doesn't abort it during the reload.
async function waitForHomeMusic(page: Page) {
  await page.waitForFunction(() => performance.getEntriesByType('resource')
    .some(entry => entry.name.endsWith('/assets/audio/home.m4a')))
}

const cupUrl = './?challenge=v2.all.1111111111111111..' + Array(5).fill('1-60000-0').join('_') + '&cat=orange&name=奶糖'

test('五关全能赛 · 好友邀请、重试计时、累计成绩和跨刷新续赛', async ({ page, hasTouch }, info) => {
  test.setTimeout(60000)
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto(cupUrl)
  await expect(page.locator('#inviter')).toHaveText('奶糖')
  await page.screenshot({ path: info.outputPath('cup-invite.png') })
  await press('#accept')
  await expect(page.locator('#time')).toHaveText('00:01')
  await press('#retry')
  await expect(page.locator('#time')).not.toHaveText('00:00')
  await finishLounge(page, await controls(page, hasTouch))
  await expect(page.locator('#standings')).toContainText('暂计')
  await expect(page.locator('#best')).toHaveText('暂时领先')
  await expect(page.locator('#challenge')).toBeHidden()
  await page.screenshot({ path: info.outputPath('cup-stage.png') })
  await press('#next')
  await expect(page.locator('#target')).toContainText('第 2/5 关')
  await press('#back')
  await expect(page.locator('#start')).toBeVisible()
  await waitForHomeMusic(page)
  await page.reload()
  await press('#open-center')
  await expect(page.locator('#continue-cup')).toContainText('继续第 2 关')
  await page.screenshot({ path: info.outputPath('cup-continue.png') })
  await press('#continue-cup')
  await expect(page.locator('#room')).toHaveAttribute('aria-label', /厨房/)
  await expect(page.locator('#target')).toContainText('好友')
  expect(await page.evaluate(() => localStorage.getItem('meowventure.save.v1'))).toBeNull()
})

test('挑战中心 · 发起五关与单关，回邀去重和小屏战绩翻页', async ({ page, hasTouch }, info) => {
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await press('#open-center')
  await press('#cup')
  await expect(page.locator('#target')).toContainText('发起挑战')
  await press('#back')
  await press('#open-center')
  await page.locator('#single-level').selectOption('garden')
  await press('#single')
  await expect(page.locator('#room')).toHaveAttribute('aria-label', /第四关/)
  await press('#back')
  await expect(page.locator('#start')).toBeVisible()
  await waitForHomeMusic(page)
  const sent = readInvite(new URL(cupUrl, page.url()).searchParams)!
  await page.evaluate(t => {
    const key = 'meowventure.challenges.v2'
    const data = JSON.parse(localStorage.getItem(key)!)
    data.sent = [t]
    localStorage.setItem(key, JSON.stringify(data))
  }, sent)
  const reply = cupUrl.replace('1111111111111111..', '2222222222222222.1111111111111111.').replace('奶糖', '朋友甲')
  await page.goto(reply)
  await expect(page.locator('#invite-note')).toContainText('已记入挑战中心')
  await page.reload()
  await press('#decline')
  await expect(page.locator('#stats')).toContainText('1 场')
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(reply.replace('2222222222222222', '3333333333333333').replace('朋友甲', '朋友乙'))
  await press('#rotate')
  await press('#decline')
  await expect(page.locator('#stats')).toContainText('2 场')
  await expect(page.locator('#history')).toContainText('朋友乙')
  await page.screenshot({ path: info.outputPath('center-small.png') })
  await expect(page.locator('#history-actions')).toBeInViewport({ ratio: 0.99 })
  await press('#older')
  await expect(page.locator('#history')).toContainText('朋友甲')
  await press('#newer')
  await expect(page.locator('#history')).toContainText('朋友乙')
})

test('独立音量可试听、跨场景和刷新保存，全部静音保留两项设置', async ({ page, hasTouch }, info) => {
  const press = (selector: string) => hasTouch ? page.locator(selector).tap() : page.locator(selector).click()
  const signal = await monitorOutput(page)
  await page.goto('./')
  await press('#home [data-volume]')
  const music = page.locator('#music-volume')
  const effects = page.locator('#effects-volume')
  await expect(music).toHaveValue('80')
  await expect(effects).toHaveValue('80')
  await expect.poll(signal).toBe(true)
  await press('#music-volume')
  await expect(music).toHaveValue('50')
  await page.screenshot({ path: info.outputPath('volume.png') })
  await music.press('Home')
  await expect.poll(signal).toBe(false)
  await effects.press('ArrowRight')
  await expect.poll(signal, { intervals: [20] }).toBe(true)
  await press('#mixer [data-mute]')
  await expect.poll(signal).toBe(false)
  await press('#close-volume')
  await press('#start')
  await landOn(page, '地面')
  await press('#suspend')
  await press('#pause [data-volume]')
  await expect(music).toHaveValue('0')
  await expect(effects).toHaveValue('85')
  await expect(page.locator('#mixer [data-mute]')).toHaveAttribute('aria-pressed', 'true')
  await press('#mixer [data-mute]')
  await effects.press('Home')
  await expect.poll(signal).toBe(false)
  await music.press('End')
  await press('#close-volume')
  await press('#resume')
  await expect.poll(signal).toBe(true)
  await page.reload()
  await press('#home [data-volume]')
  await expect(music).toHaveValue('100')
  await expect(effects).toHaveValue('0')
  await expect.poll(signal).toBe(true)
  await press('#reset-volume')
  await expect(music).toHaveValue('80')
  await expect(effects).toHaveValue('80')
  await page.keyboard.press('Escape')
  await expect(page.locator('#mixer')).toBeHidden()
  await expect(page.locator('#home [data-volume]')).toBeFocused()
})

test('我的犯罪生涯 · 损坏存档、逐关恢复、选关和刷新', async ({ page, hasTouch }, info) => {
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await expect(page.locator('#start')).toBeVisible()
  await page.evaluate(() => localStorage.setItem('meowventure.save.v1', '{'))
  await page.reload()
  await press('#open-career')
  const rows = page.locator('#case-list button')
  await expect(rows).toHaveCount(5)
  await expect(rows.first()).toBeEnabled()
  await expect(rows.nth(1)).toBeDisabled()
  await expect(page.locator('#career-totals')).toContainText('通关 0/5')
  await page.keyboard.press('Escape')
  await expect(page.locator('#open-career')).toBeFocused()
  await page.evaluate(() => localStorage.setItem('meowventure.save.v1', JSON.stringify({
    version: 1, lounge: { bestStars: 3, bestTimeMs: 18703 }, kitchen: { bestStars: 2, bestTimeMs: 25360 },
    balcony: { bestStars: 8, bestTimeMs: 5000 },
  })))
  await page.reload()
  await page.locator('#cat-name').fill('小汤圆')
  await press('#open-career')
  await expect(page.locator('#career-cat')).toHaveText('小汤圆')
  await expect(page.locator('#career-totals')).toHaveText('通关 2/5 星星 5/15')
  await expect(rows.first()).toContainText('最快 00:18.703')
  await expect(rows.first().locator('.earned')).toHaveCount(3)
  await expect(rows.nth(2)).toBeEnabled()
  await expect(rows.nth(3)).toBeDisabled()
  await page.screenshot({ path: info.outputPath('career.png') })
  await press('#close-career')
  await press('#open-career')
  await press('#case-list button:nth-child(3)')
  await expect(page.locator('#room')).toHaveAccessibleName('第三关 · 阳台晾猫日')
  await expect(page.locator('#player-name')).toHaveText('小汤圆')
  await press('#back')
  await expect(page.locator('#open-career')).toBeVisible()
})

test('我的犯罪生涯 · 禁用存储时仍可通关、选关，刷新后从头开始', async ({ page, hasTouch }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Blocked', 'SecurityError') },
  }))
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await press('#open-career')
  await expect(page.locator('#career-note')).toContainText('仅本页')
  await press('#case-list button:first-child')
  await landOn(page, '地面')
  await finishLounge(page, await controls(page, hasTouch))
  await expect(page.locator('#best')).toContainText('仅本页')
  await press('#home-again')
  await press('#open-career')
  await expect(page.locator('#career-totals')).toContainText('通关 1/5')
  await press('#case-list button:nth-child(2)')
  await expect(page.locator('#room')).toHaveAccessibleName('第二关 · 厨房滑滑梯')
  await landOn(page, '地面')
  await press('#back')
  await waitForHomeMusic(page)
  await page.reload()
  await press('#open-career')
  await expect(page.locator('#case-list button').nth(1)).toBeDisabled()
})

test('犯罪档案馆 · 旧星级、空位线索、成就隐藏和回关', async ({ page, hasTouch }, info) => {
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.addInitScript(() => localStorage.setItem('meowventure.save.v1', JSON.stringify({
    version: 1, lounge: { bestStars: 3, bestTimeMs: 21003 }, kitchen: { bestStars: 2, bestTimeMs: 26021 },
    archive: { cups: 30, flatTicks: 3600, loss: 9999, passing: true },
  })))
  await page.goto('./')
  await press('#open-career')
  await expect(page.locator('#case-list')).toContainText('待补录')
  await page.screenshot({ path: info.outputPath('case-hints.png') })
  await press('#open-archive')
  await expect(page.locator('#file-list button').first()).toContainText('去补录')
  await expect(page.locator('#file-list')).toContainText('扫地机器人好像缺个杯架')
  await expect(page.locator('#file-list')).not.toContainText('移动杯架')
  await expect(page.locator('#file-list button').last()).toBeDisabled()
  await press('#show-medals')
  await expect(page.locator('#medals .earned')).toHaveCount(3)
  await expect(page.locator('#medals')).toContainText('反牛顿学')
  await expect(page.locator('#medals')).not.toContainText('铲屎官破产')
  await page.screenshot({ path: info.outputPath('medals.png') })
  await press('#show-files')
  await press('#file-list button:first-child')
  await landOn(page, '地面')
  await expect(page.locator('#room')).toHaveAccessibleName('第一关 · 沙发底下有什么')
})

for (const complete of [false, true]) {
  test('圣诞袜隐藏关 · ' + (complete ? '敲铃三星' : '跳过雪橇一星'), async ({ page, hasTouch }, info) => {
    test.setTimeout(50000)
    const press = (selector: string) => hasTouch ? page.locator(selector).tap() : page.locator(selector).click()
    const capture = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    await page.goto('./')
    await press('#stocking')
    await press('#stocking')
    await expect(page.locator('#start')).toBeVisible()
    await capture('stocking')
    await press('#stocking')
    await landOn(page, '雪地')
    await capture('christmas')
    const input = await controls(page, hasTouch)
    const ring = async (x: number, n: number) => {
      await reach(page, x)
      await input.release()
      await input.punch()
      await expect(page.locator('#socks')).toHaveText(`铃铛 ${n}/3`)
      await input.holdRight()
    }
    await input.holdRight()
    await input.jump(true)
    await landOn(page, '红礼盒')
    if (complete) {
      await ring(632, 1)
      await reach(page, 853)
      await input.crawl()
      await reach(page, 1010)
      await input.stand()
      await ring(1432, 2)
      await reach(page, 1660)
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await input.release()
      await press('#resume')
      await input.holdRight()
      await reach(page, 1960)
      await reach(page, 1800, true)
      await input.release()
      await landOn(page, '雪地')
      await expect(page.locator('#socks')).toHaveText('铃铛 2/3')
      await expect(page.locator('#count')).toHaveText('2/5')
      await input.holdRight()
    } else {
      await reach(page, 743)
      await input.jump(true)
      await landOn(page, '雪橇')
      await reach(page, 1500)
    }
    await reach(page, 1930)
    await input.jump(true)
    await landOn(page, '雪地')
    await reach(page, 2190)
    await input.jump(true)
    await landOn(page, '绿礼盒')
    if (complete) {
      await ring(2420, 3)
      await input.release()
      await capture('lit-tree')
      await input.holdRight()
    }
    await reach(page, 2500)
    await input.jump(true)
    await landOn(page, '红礼盒')
    await reach(page, 2740)
    await input.jump(true)
    await expect(page.locator('#result')).toBeVisible()
    await input.release()
    await expect(page.locator('#stars .earned')).toHaveCount(complete ? 3 : 1)
    await expect(page.locator('#challenge')).toBeHidden()
    await expect(page.locator('#next')).toBeHidden()
    expect(await page.evaluate(() => localStorage.getItem('meowventure.save.v1'))).toBeNull()
    await expect(page.locator('#ending')).toBeHidden()
    await expect(page.locator('#summary')).not.toContainText('余额')
    await capture('christmas-score')
    await press('#again')
    await expect(page.locator('#socks')).toHaveText('铃铛 0/3')
    await expect(page.locator('#count')).toHaveText('0/5')
    await press('#back')
    await press('#open-gallery')
    await expect(page.locator('#prints button:enabled')).toHaveText(['毛线球的诱惑', '平安夜响叮当'])
    await press('#close-gallery')
    await press('#start')
    await landOn(page, '地面')
    await expect(page.locator('#socks')).toBeHidden()
  })
}

test('猫猫写真馆 · 换猫、清屏、翻页与原图导出不影响冒险', async ({ page, hasTouch }, info) => {
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await expect(page.locator('#open-gallery')).toBeVisible()
  await page.screenshot({ path: info.outputPath('gallery-home.png') })
  await press('#open-gallery')
  await expect(page.locator('#prints button:enabled')).toHaveText(['毛线球的诱惑'])
  await expect(page.locator('#prints button:disabled canvas')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('locked.png') })
  await press('#close-gallery')
  const savedProgress = await page.evaluate(() => {
    const best = { bestStars: 1, bestTimeMs: 50000 }
    const saved = JSON.stringify({ version: 1, lounge: best, kitchen: best })
    localStorage.setItem('meowventure.save.v1', saved)
    return saved
  })
  await press('#open-gallery')
  await expect(page.locator('#prints button:enabled')).toHaveText(['毛线球的诱惑', '沙发上的午后', '面粉大作战'])
  await expect(page.locator('#prints button:disabled')).toHaveCount(10)
  await expect(page.getByRole('button', { name: '通关第六关解锁' })).toBeDisabled()
  const preview = (i: number) => page.locator('#prints canvas').nth(i).evaluate(canvas =>
    (canvas as HTMLCanvasElement).toDataURL())
  const cover = await preview(0)
  const portraits = new Set([await preview(1)])
  for (const cat of ['橘猫', '英短金渐层', '暹罗猫', '布偶猫']) {
    await press('#models [aria-label="' + cat + '"]')
    portraits.add(await preview(1))
  }
  expect(await preview(0)).toBe(cover)
  expect(portraits.size).toBe(5)
  await page.screenshot({ path: info.outputPath('album.png') })
  await press('#prints button:first-child')
  await press('#prev-photo')
  await expect(page.locator('#photo-title')).toHaveText('面粉大作战')
  await press('#next-photo')
  await press('#next-photo')
  await expect(page.locator('#photo-title')).toHaveText('沙发上的午后')
  await page.screenshot({ path: info.outputPath('viewer.png') })
  await press('#clean-photo')
  await expect(page.locator('#photo-tools')).toBeHidden()
  await page.screenshot({ path: info.outputPath('clean.png') })
  await press('#photo')
  const download = page.waitForEvent('download')
  await press('#save-photo')
  const saved = await download
  expect(saved.suggestedFilename()).toBe('沙发上的午后-布偶猫.png')
  const png = PNG.sync.read(readFileSync(await saved.path()))
  expect([png.width, png.height]).toEqual([1280, 720])
  const displayed = await page.locator('#photo img').first().evaluate(img => {
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 720
    canvas.getContext('2d')!.drawImage(img as HTMLImageElement, 0, 0)
    return canvas.toDataURL()
  })
  expect(png.data.equals(PNG.sync.read(Buffer.from(displayed.split(',')[1]!, 'base64')).data)).toBe(true)
  if (hasTouch) {
    const session = await page.context().newCDPSession(page)
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 560, y: 170 }] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 340, y: 170 }] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else await page.keyboard.press('ArrowRight')
  await expect(page.locator('#photo-title')).toHaveText('面粉大作战')
  await expect(page.locator('#photo-tools')).toBeVisible()
  await press('#to-album')
  await press('#close-gallery')
  await expect(page.locator('#open-gallery')).toBeFocused()
  await expect(page.locator('#breeds input:checked')).toHaveValue('exotic')
  expect(await page.evaluate(() => localStorage.getItem('meowventure.save.v1'))).toBe(savedProgress)
  await press('#start')
  await landOn(page, '地面')
  await press('#back')
  await press('#open-gallery')
  await expect(page.locator('#models [aria-pressed=true]')).toHaveAttribute('aria-label', '加菲猫')
  await page.keyboard.press('Escape')
  await expect(page.locator('#gallery')).toBeHidden()
})

test('猫猫写真馆 · 旧存档解锁结局，手动横屏可清屏返回', async ({ page, hasTouch }, info) => {
  await page.addInitScript(() => localStorage.setItem('meowventure.save.v1', JSON.stringify({
    version: 1, store: { bestStars: 1, bestTimeMs: 50000 },
  })))
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await press('#open-gallery')
  await expect(page.locator('#prints button:enabled')).toHaveText(['毛线球的诱惑', '深夜收银员', '今晚吃罐头'])
  await page.screenshot({ path: info.outputPath('gallery.png') })
  await page.setViewportSize({ width: 320, height: 568 })
  await press('#rotate')
  await expect(page.locator('#restore')).toBeHidden()
  await page.screenshot({ path: info.outputPath('gallery-rotated.png') })
  await press('#prints button:last-child')
  await expect(page.locator('#photo-title')).toHaveText('今晚吃罐头')
  await expect(page.locator('#save-photo')).toBeInViewport({ ratio: 1 })
  await press('#photo')
  await expect(page.locator('#photo-tools')).toBeHidden()
  await page.keyboard.press('Escape')
  await press('#to-album')
  await press('#close-gallery')
  await expect(page.locator('#restore')).toBeVisible()
})

test('我的抓拍 · 挑战中同时移动和拍照，暂停清屏，原图跨刷新和删除', async ({ page, hasTouch }, info) => {
  test.setTimeout(60000)
  const press = (selector: string) => hasTouch ? page.locator(selector).tap() : page.locator(selector).click()
  const timer = () => page.locator('#time').getAttribute('datetime')
  await page.goto('./?challenge=v1.lounge.1.60000')
  await press('#accept')
  await landOn(page, '地面')
  await page.screenshot({ path: info.outputPath('camera.png') })
  const before = await timer()
  if (hasTouch) {
    const session = await page.context().newCDPSession(page)
    const point = async (selector: string, id: number) => {
      const box = (await page.locator(selector).boundingBox())!
      return { id, x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    const right = await point('[data-action="right"]', 1)
    const capture = await point('#capture', 2)
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right, capture] })
    await expect(page.locator('[data-action="right"]')).toHaveClass(/pressed/)
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.keyboard.down('ArrowRight')
    await page.keyboard.down('p')
    await page.keyboard.down('p')
    await page.keyboard.up('p')
    await page.keyboard.up('ArrowRight')
  }
  await expect(page.locator('#capture-status')).toHaveText('已存入写真馆 · 我的抓拍')
  await expect.poll(timer).not.toBe(before)
  await expect(page.locator('#pause')).toBeHidden()
  await press('#suspend')
  const paused = await timer()
  await press('#open-camera')
  await page.screenshot({ path: info.outputPath('paused-photo.png') })
  await press('#hide-camera')
  for (const selector of ['#capture-tools', '#pad', '#keys', '.toolbar', '#pause', '#capture-status']) {
    await expect(page.locator(selector)).toBeHidden()
  }
  await page.screenshot({ path: info.outputPath('paused-clean.png') })
  const frame = await page.locator('#stage canvas').evaluate(el => (el as HTMLCanvasElement).toDataURL().split(',')[1]!)
  await press('#capture-screen')
  await press('#keep-frame')
  await expect(page.locator('#capture-status')).toContainText('已存入')
  const download = page.waitForEvent('download')
  await press('#download-frame')
  const png = PNG.sync.read(readFileSync(await (await download).path()))
  expect([png.width, png.height]).toEqual([1280, 720])
  expect(png.data.equals(PNG.sync.read(Buffer.from(frame, 'base64')).data)).toBe(true)
  await press('#camera-hud')
  const decorated = page.waitForEvent('download')
  await press('#download-frame')
  const decoratedPath = await (await decorated).path()
  const hud = PNG.sync.read(readFileSync(decoratedPath))
  expect(hud.data.equals(png.data)).toBe(false)
  expect(hud.data.subarray(1280 * 4 * 280, 1280 * 4 * 450).equals(
    png.data.subarray(1280 * 4 * 280, 1280 * 4 * 450))).toBe(true)
  await page.screenshot({ path: info.outputPath('hud-preview.png') })
  await press('#close-camera')
  await expect(page.locator('#pause-hud')).toHaveAttribute('aria-pressed', 'true')
  expect(await timer()).toBe(paused)
  await press('#resume')
  await expect.poll(timer).not.toBe(paused)
  await press('#retry')
  await press('#back')
  await expect(page.locator('#home')).toBeVisible()
  await page.goto('./')
  await press('#open-gallery')
  await press('#shots-tab')
  await expect(page.locator('#prints img')).toHaveCount(2)
  await expect(page.locator('#models')).toBeHidden()
  await page.screenshot({ path: info.outputPath('snapshots.png') })
  await press('#prints button:first-child')
  await expect(page.locator('#photo-hud')).toHaveAttribute('aria-pressed', 'true')
  const withControls = page.waitForEvent('download')
  await press('#save-photo')
  const file = await withControls
  await file.saveAs(info.outputPath('hud-export.png'))
  expect(PNG.sync.read(readFileSync(await file.path())).data.equals(hud.data)).toBe(true)
  await press('#photo-hud')
  const again = page.waitForEvent('download')
  await press('#save-photo')
  expect(PNG.sync.read(readFileSync(await (await again).path())).data.equals(png.data)).toBe(true)
  page.once('dialog', dialog => dialog.dismiss())
  await press('#delete-photo')
  await expect(page.locator('#viewer')).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await press('#delete-photo')
  await expect(page.locator('#prints img')).toHaveCount(1)
  await press('#scenes-tab')
  await expect(page.locator('#prints button:enabled')).toHaveCount(1)
  await expect(page.locator('#models')).toBeHidden()
  await press('#shots-tab')
  await expect(page.locator('#prints img')).toHaveCount(1)
  expect(await page.evaluate(() => localStorage.getItem('meowventure.save.v1'))).toBeNull()
})

test('我的抓拍 · 禁止存储仍能临时收藏，手动横屏可删除', async ({ page, hasTouch }, info) => {
  const press = (selector: string) => hasTouch ? page.locator(selector).tap() : page.locator(selector).click()
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', {
    get() { throw new DOMException('storage disabled', 'SecurityError') },
  }))
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./')
  await press('#rotate')
  await press('#start')
  await landOn(page, '地面')
  await press('#capture')
  await expect(page.locator('#capture-status')).toContainText('仅本页有效')
  await press('#back')
  await press('#open-gallery')
  await press('#shots-tab')
  await expect(page.locator('#prints img')).toHaveCount(1)
  await expect(page.locator('#prints button')).toContainText('仅本页')
  await press('#prints button')
  await expect(page.locator('#save-photo')).toBeInViewport({ ratio: 1 })
  await press('#photo-hud')
  await expect(page.locator('#save-photo')).toBeEnabled()
  await page.screenshot({ path: info.outputPath('shot-rotated.png') })
  page.once('dialog', dialog => dialog.accept())
  await press('#delete-photo')
  await expect(page.locator('#prints')).toContainText('还没有抓拍')
})

test('我的抓拍 · 连拍后直接回首页，翻页和删除末页最后一张', async ({ page, hasTouch }, info) => {
  const press = (selector: string) => hasTouch ? page.locator(selector).tap() : page.locator(selector).click()
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto('./')
  await press('#start')
  await landOn(page, '地面')
  await page.evaluate(() => {
    const camera = document.querySelector<HTMLButtonElement>('#capture')!
    for (let i = 0; i < 9; i++) camera.click()
    document.querySelector<HTMLButtonElement>('#back')!.click()
  })
  await press('#open-gallery')
  await press('#shots-tab')
  await expect(page.locator('#prints img')).toHaveCount(8)
  await expect(page.locator('#older-shots')).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: info.outputPath('snapshots-full.png') })
  await press('#older-shots')
  await expect(page.locator('#prints img')).toHaveCount(1)
  await press('#prints button')
  page.once('dialog', dialog => dialog.accept())
  await press('#delete-photo')
  await expect(page.locator('#prints img')).toHaveCount(8)
  await expect(page.locator('#older-shots')).toBeDisabled()
  await expect(page.locator('#newer-shots')).toBeDisabled()
})

for (const full of [false, true]) {
  test('快递大逃亡 · ' + (full ? '上下层折返、蹬墙和三星' : '扫描回档与普通路线'), async ({ page, hasTouch }, info) => {
    test.setTimeout(120000)
    const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    const still = !full && hasTouch
    if (still) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./?level=6')
    await press('#parcel')
    const input = await controls(page, hasTouch)
    const jumpAt = async (x: number, surface: string) => {
      await reach(page, x)
      await input.jump(true)
      await landOn(page, surface)
    }
    const stop = async (x: number, left = false) => {
      await reach(page, x, left)
      await input.release(left)
    }
    const floor = () => landOn(page, '仓库地面')
    const goal = page.locator('#goal')
    await floor()
    await snap('dispatch')
    await input.holdRight()
    if (!full) {
      await reach(page, 780)
      await reach(page, 260, true)
      await input.release()
      await floor()
      await expect(page.locator('#count')).toHaveText('1/10')
      await input.holdRight()
    }
    await reach(page, 620)
    await input.crawl()
    await reach(page, 1250)
    await input.stand()
    await jumpAt(1310, '收件箱')
    if (!full) {
      await reach(page, 1650)
      await reach(page, 1530, true)
      await input.release()
      await landOn(page, '收件箱')
      await expect(page.locator('#count')).toHaveText('2/10')
      await input.holdRight()
    }
    await jumpAt(1590, '蓝标箱')
    await jumpAt(1920, '红标箱')
    if (full) {
      await stop(2190)
      await input.jump(false)
      await expect(page.locator('#count')).toHaveText('4/10')
      await landOn(page, '红标箱')
      await input.holdRight()
    }
    await jumpAt(2270, '分拣台')
    await reach(page, 2880)
    if (full) {
      await input.crawl()
      await reach(page, 3400)
      await input.stand()
      await reach(page, 3770)
      await reach(page, 4160)
      await stop(4480)
      await input.holdLeft()
      await input.jump(false)
      await landOn(page, '退货架')
      await stop(3400, true)
      await input.holdRight()
      await stop(3760)
      await input.punch()
      await expect(goal).toContainText('箱子右边')
      await input.holdRight()
      await stop(4250)
      await input.holdLeft()
      await stop(4210, true)
      await input.punch()
      await expect(goal).toContainText('冲向')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await expect(page.locator('#pause')).toBeVisible()
      await page.waitForTimeout(1750)
      await expect(page.locator('#mischief')).not.toHaveClass(/done/)
      await press('#resume')
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await snap('returns')
      await input.holdRight()
    } else {
      await jumpAt(3070, '退货架')
      await reach(page, 4000)
    }
    await reach(page, 4650)
    if (full) {
      await input.crawl()
      await reach(page, 5010)
      await input.stand()
      await stop(5170)
      await expect(goal).toContainText('秘密仓')
      await snap('mint')
      await input.holdRight()
      await input.crawl()
      await reach(page, 5640)
      await input.stand()
    } else {
      await input.jump(true)
      await landOn(page, '易碎箱左侧')
      await reach(page, 5480)
    }
    await reach(page, 6140)
    await reach(page, 6300)
    await input.jump(true)
    if (full) {
      await expect(goal).toContainText('蹬墙跳！')
      await input.jump(true)
      await expect(page.locator('#count')).toHaveText('8/10')
    }
    await landOn(page, '高货架')
    await stop(6570)
    await snap('dock')
    await input.holdRight()
    if (!full) {
      await reach(page, 6900)
      await reach(page, 6120, true)
      await input.release()
      await floor()
      await input.holdRight()
      await jumpAt(6300, '高货架')
    }
    await reach(page, 6790)
    await input.crawl()
    await reach(page, 7105)
    await input.stand()
    await reach(page, 7110)
    await input.jump(true)
    // Leave room for touch release latency before the dock ends at x=7400.
    await stop(7295)
    await landOn(page, '装货台')
    // Room reverses the lift only after a whole physics step crosses each endpoint.
    const { range, speed } = parcel.platforms.find(p => p.id === 'lift')!.slide!
    const quarterSteps = Math.ceil(range * physicsFps / Math.abs(speed))
    await waitForTime(page, ms => {
      // Start late in the descent so the lift rises toward the transfer box after landing.
      const step = Math.round(ms * physicsFps / 1000) % (4 * quarterSteps)
      return step >= quarterSteps / 2 && step < quarterSteps
    })
    // jump(true) presses both touch points together, avoiding a run off the dock.
    if (!hasTouch) await input.holdRight()
    await input.jump(true)
    await landOn(page, '吊箱')
    await jumpAt(7670, '转运箱')
    await jumpAt(8000, '落货箱')
    if (full) {
      await stop(8255)
      await input.jump(false)
      await expect(page.locator('#count')).toHaveText('10/10')
      await landOn(page, '落货箱')
      await input.holdRight()
    }
    await jumpAt(8320, '快递车')
    const ending = page.locator('#ending')
    await expect(ending.or(page.locator('#result')).filter({ visible: true })).toBeVisible()
    if (still) await expect(ending).toBeHidden()
    else await expect(ending).toBeVisible()
    await input.release()
    if (!still) {
      await expect(page.locator('#epilogue')).toContainText(full ? '327' : '洗衣店')
      await expect(page.locator('#result')).toBeHidden()
      const elapsed = await page.locator('#time').getAttribute('datetime')
      await page.waitForTimeout(hasTouch ? 1600 : 2200)
      await snap('parcel-ride')
      expect(await page.locator('#time').getAttribute('datetime')).toBe(elapsed)
      if (hasTouch) {
        await press('#score')
        await expect(ending).toBeHidden({ timeout: 1000 })
      }
    }
    await expect(page.locator('#result')).toBeVisible()
    await expect(ending).toBeHidden()
    await expect(page.locator('#next')).toHaveText('下一关 · 泡泡洗衣店')
    await expect(page.locator('#stars .earned')).toHaveCount(full ? 3 : 1)
    const collected = Number((await page.locator('#count').textContent())!.split('/')[0])
    expect(collected).toBeGreaterThan(0)
    await expect(page.locator('#summary')).toContainText('余额 ' + collected)
    await expect(page.locator('#challenge')).toBeHidden()
    await page.locator('#score-card').evaluate(async card => {
      await Promise.all(card.getAnimations({ subtree: true }).filter(a =>
        a.effect?.getTiming().iterations !== Infinity).map(a => a.finished))
    })
    await snap('parcel-result')
    if (full) {
      await press('#next')
      await landOn(page, '瓷砖')
    } else {
      await press('#again')
      await floor()
    }
    await expect(page.locator('#count')).toHaveText('0/10')
    await expect(page.locator('#mischief')).not.toHaveClass(/done/)
    await press('#back')
    await waitForHomeMusic(page)
    await page.reload()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('meowventure.save.v1')!).archive.balance))
      .toBe(collected)
    await press('#open-gallery')
    await press('#prints button:has-text("搭车去兜风")')
    await expect(page.locator('#photo-title')).toHaveText('搭车去兜风')
    await snap('parcel-photo')
    await press('#to-album')
    await press('#close-gallery')
    await press('#open-career')
    await expect(page.locator('#career-totals')).toContainText('通关 0/5')
    await press('#switch-act')
    await expect(page.locator('#career-totals')).toContainText(full ? '3/15' : '1/15')
    await expect(page.locator('#career-rank')).toHaveText(full ? '金爪 · 无痕' : '猫猫出逃记')
    await expect(page.locator('#case-list button:enabled')).toHaveCount(2)
    await snap('act-two')
  })
}

test('第二幕 · 解锁条件、全关小屏布局与地图入口', async ({ page, hasTouch }, info) => {
  test.setTimeout(60000)
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./')
  await press('#open-career')
  await press('#switch-act')
  await expect(page.locator('#case-list button:disabled')).toHaveCount(5)
  await press('#close-career')
  await page.evaluate(() => {
    const best = { bestStars: 3, bestTimeMs: 30000 }
    localStorage.setItem('meowventure.save.v1', JSON.stringify({
      version: 1, lounge: best, kitchen: best, balcony: best, garden: best, store: best,
    }))
  })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.reload()
  await press('#rotate')
  await expect(page.locator('#parcel')).toBeVisible()
  await page.screenshot({ path: info.outputPath('unlocked.png') })
  const checkLayout = async () => {
    const buttons = await page.locator('#home button:visible, #restore:visible').evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect().toJSON()))
    for (const [i, a] of buttons.entries()) {
      for (const b of buttons.slice(i + 1)) {
        expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)
      }
    }
  }
  await checkLayout()
  await press('#open-career')
  await expect(page.locator('#career-totals')).toContainText('15/15')
  await press('#switch-act')
  await expect(page.locator('#case-list button').first()).toBeInViewport({ ratio: 1 })
  await expect(page.locator('#case-list button').last()).toBeDisabled()
  await page.screenshot({ path: info.outputPath('act-two-rotated.png') })
  await press('#case-list button:first-child')
  await landOn(page, '仓库地面')
  await page.screenshot({ path: info.outputPath('dispatch-rotated.png') })
  await page.evaluate(() => {
    const key = 'meowventure.save.v1'
    const save = JSON.parse(localStorage.getItem(key)!)
    localStorage.setItem(key, JSON.stringify({ ...save, parcel: save.store }))
  })
  await press('#back')
  await expect(page.locator('#suds')).toBeVisible()
  await page.screenshot({ path: info.outputPath('seven-rotated.png') })
  await checkLayout()
  await press('#suds')
  await landOn(page, '瓷砖')
  for (const [previous, next, floor] of [['suds', 'clinic', '医院地砖'], ['clinic', 'market', '石板路'], ['market', 'roof', '青瓦']] as const) {
    await page.evaluate(id => {
      const key = 'meowventure.save.v1'
      const save = JSON.parse(localStorage.getItem(key)!)
      localStorage.setItem(key, JSON.stringify({ ...save, [id]: save.store }))
    }, previous)
    await press('#back')
    await expect(page.locator('#' + next)).toBeVisible()
    await page.screenshot({ path: info.outputPath(next + '-rotated.png') })
    await checkLayout()
    await press('#' + next)
    await landOn(page, floor)
  }
})

for (const full of [false, true]) {
  test('泡泡洗衣店 · ' + (full ? '五泡金爪、三香连锁和三星' : '破泡回落、湿地回档和普通路线'), async ({ page, hasTouch }, info) => {
    test.setTimeout(105000)
    const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    if (!full) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./?level=7')
    await press('#suds')
    const input = await controls(page, hasTouch)
    const jump = async (x: number, label: string) => {
      await reach(page, x)
      await input.jump(true)
      await landOn(page, label)
    }
    const stop = async (x: number) => {
      await reach(page, x)
      await input.release()
    }
    const tip = async (x: number, count: number) => {
      if (!full) return
      await stop(x)
      await input.punch()
      await expect(page.locator('#socks')).toHaveText('洗涤剂 ' + count + '/3')
      await input.holdRight()
    }
    const floor = () => landOn(page, '瓷砖')
    await floor()
    await snap('suds')
    await input.holdRight()
    await jump(460, '大泡泡')
    await stop(690)
    if (!full) {
      await floor()
      await press('#retry')
      await floor()
      await expect(page.locator('#count')).toHaveText('0/10')
      await input.holdRight()
      await jump(460, '大泡泡')
      await stop(690)
    }
    await expect(page.locator('#goal')).toContainText('趁泡泡')
    await input.holdRight()
    await input.jump(true)
    await landOn(page, '洗衣台')
    await tip(1120, 1)
    await reach(page, 1500)
    if (full) {
      for (let i = 0; i < 5; i++) await jump(1530 + i * 276, '彩泡' + (i + 1))
      await expect(page.locator('#goal')).toHaveText('金爪到手！')
    } else {
      await stop(1550)
      await floor()
      await input.holdLeft()
      await input.jump(false)
      await landOn(page, '洗衣台')
      await input.release(true)
      await input.holdRight()
      await reach(page, 2600)
    }
    await reach(page, 3200)
    if (!full) {
      await reach(page, 3860)
      await reach(page, 3200, true)
      await input.release()
      await floor()
      await expect(page.locator('#count')).toHaveText('2/10')
      await input.holdRight()
    }
    await jump(3910, '瓷砖')
    await jump(4690, '衣篮')
    await tip(4900, 2)
    await jump(5020, '熨衣板')
    if (full) {
      await stop(5320)
      await input.jump(false)
      await expect(page.locator('#count')).toHaveText('7/10')
      await landOn(page, '熨衣板')
      await snap('dryer')
      await input.holdRight()
    }
    await reach(page, 5550)
    await input.crawl()
    await reach(page, 6130)
    await input.stand()
    await jump(6220, '浴巾架')
    await tip(6720, 3)
    await stop(7300)
    if (full) {
      await input.punch()
      await expect(page.locator('#goal')).toContainText('混合')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await expect(page.locator('#pause')).toBeVisible()
      await page.waitForTimeout(1900)
      await expect(page.locator('#mischief')).not.toHaveClass(/done/)
      await press('#resume')
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await snap('spin')
    }
    await input.holdRight()
    if (full) {
      await reach(page, 7920)
      await reach(page, 7800, true)
      await input.release()
      await floor()
      await expect(page.locator('#count')).toHaveText('9/10')
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await input.holdRight()
    }
    await jump(7880, '漂洗泡泡')
    await jump(8140, '脱水泡泡')
    await jump(8410, '取衣台')
    if (full) {
      await expect(page.locator('#ending')).toBeVisible()
      await input.release()
      await page.waitForTimeout(1500)
      await snap('float')
      await press('#score')
    }
    await expect(page.locator('#result')).toBeVisible()
    if (!full) await input.release()
    await expect(page.locator('#stars .earned')).toHaveCount(full ? 3 : 1)
    await expect(page.locator('#challenge')).toBeHidden()
    await expect(page.locator('#next')).toContainText('宠物医院惊魂')
    if (full) await expect(page.locator('#discoveries')).toContainText('连踩五泡')
    await expect(page.locator('#summary')).toContainText(full ? '余额 10' : '余额 7')
    await page.locator('#score-card').evaluate(async card => {
      await Promise.all(card.getAnimations({ subtree: true }).filter(a =>
        a.effect?.getTiming().iterations !== Infinity).map(a => a.finished))
    })
    await snap('suds-result')
    await press('#again')
    await floor()
    await expect(page.locator('#socks')).toHaveText('洗涤剂 0/3')
    await expect(page.locator('#count')).toHaveText('0/10')
    await press('#back')
    await waitForHomeMusic(page)
    await page.reload()
    await press('#open-career')
    await press('#switch-act')
    await expect(page.locator('#career-totals')).toContainText(full ? '3/15' : '1/15')
    await expect(page.locator('#case-list button').nth(2)).toBeEnabled()
    await expect(page.locator('#case-list button').first()).toBeDisabled()
    await press('#close-career')
    await press('#open-gallery')
    await press('#prints button:has-text("泡泡上的猫")')
    await snap('suds-photo')
  })
}

for (const full of [false, true]) {
  test('宠物医院惊魂 · ' + (full ? '通风管、开笼与三星' : '被发现、引狗与普通路线'), async ({ page, hasTouch }, info) => {
    test.setTimeout(93000)
    const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    if (!full) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./?level=8')
    await press('#clinic')
    const input = await controls(page, hasTouch)
    const jump = async (x: number, label: string) => {
      await reach(page, x)
      await input.jump(true)
      await landOn(page, label)
    }
    const punch = async (x: number) => {
      await reach(page, x)
      await input.release()
      await input.punch()
      await input.holdRight()
    }
    const floor = () => landOn(page, '医院地砖')
    await floor()
    await expect(page.locator('#goal')).toBeHidden()
    await input.holdRight()
    await reach(page, 450)
    await input.crawl()
    await reach(page, 858)
    await input.stand()
    await expect(page.locator('#goal')).toContainText('叼起')
    if (full) {
      await jump(1810, '托盘')
      await jump(2110, '通风管')
      await snap('clinic-vent')
    } else {
      await reach(page, 1550)
      await reach(page, 2150)
      await reach(page, 1340, true)
      await floor()
      await input.release()
      await input.holdLeft()
      await reach(page, 1140, true)
      await input.release(true)
      await input.punch()
      await input.holdRight()
      await punch(1470)
      await reach(page, 2070)
      await reach(page, 2450)
      await snap('clinic-pup')
    }
    await reach(page, 3150)
    await reach(page, 3800)
    await expect(page.locator('#socks')).toContainText('钥匙')
    await expect(page.locator('#goal')).toBeHidden()
    if (full) {
      await punch(4540)
      await jump(4930, '诊疗台')
      await punch(5250)
      await expect(page.locator('#socks')).toContainText('2/3')
      await jump(5440, '药架')
      await jump(5770, '吊柜')
      await jump(6200, '药柜')
      await punch(7030)
      await expect(page.locator('#socks')).toContainText('3/3')
      await punch(7420)
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await snap('clinic-escape')
    } else {
      await reach(page, 4350)
      await reach(page, 4920)
      await input.crawl()
      await reach(page, 5510)
      await reach(page, 6150)
      await reach(page, 6770)
      await input.stand()
      await reach(page, 7540)
    }
    await jump(8140, '推床')
    await jump(8480, '升降床')
    await jump(8770, '医院地砖')
    await jump(9150, '药箱')
    await jump(9510, '前台')
    if (full) {
      await expect(page.locator('#ending')).toBeVisible()
      await input.release()
      await press('#score')
    }
    await expect(page.locator('#result')).toBeVisible()
    if (!full) await input.release()
    await expect(page.locator('#stars .earned')).toHaveCount(full ? 3 : 1)
    if (full) await expect(page.locator('#discoveries')).toContainText('无声潜行')
    else await expect(page.locator('#discoveries')).not.toContainText('无声潜行')
    await snap('clinic-result')
    await press('#next')
    await landOn(page, '石板路')
    await expect(page.locator('#room')).toHaveAttribute('aria-label', /第九关/)
    await press('#back')
    await expect(page.locator('#market')).toBeVisible()
    await press('#open-gallery')
    await press('#prints button:has-text("今天不用打针")')
    await expect(page.locator('#photo-title')).toHaveText('今天不用打针')
    await snap('clinic-photo')
  })

  test('夜市大作战 · ' + (full ? '烤鱼连锁、追逐与三星' : '三层换路、屋顶撤离'), async ({ page, hasTouch }, info) => {
    test.setTimeout(95000)
    const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    if (!full) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./?level=9')
    await press('#market')
    const input = await controls(page, hasTouch)
    const jump = async (x: number, label: string) => {
      await reach(page, x)
      await input.jump(true)
      await landOn(page, label)
    }
    const high = async (x: number) => {
      await jump(x + 145, '雨棚')
      await jump(x + 441, '灯笼架')
    }
    await landOn(page, '石板路')
    await expect(page.locator('#goal')).toBeHidden()
    await input.holdRight()
    await reach(page, 480)
    await input.crawl()
    await reach(page, 988)
    await input.stand()
    await jump(1715, '摊位')
    await high(1830)
    await jump(2570, '石板路')
    await jump(2890, '摊位')
    if (full) {
      await reach(page, 3150)
      await input.release()
      await input.punch()
      await input.holdRight()
      await jump(3280, '雨棚')
      await jump(3460, '灯笼架')
      await snap('market-chain')
    } else await snap('market')
    await reach(page, 4020)
    await jump(4720, '摊位')
    if (full) {
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await expect(page.locator('#pause')).toBeVisible()
      await input.release()
      const clock = await page.locator('#time').getAttribute('datetime')
      await page.waitForTimeout(350)
      expect(await page.locator('#time').getAttribute('datetime')).toBe(clock)
      await press('#resume')
      await input.holdRight()
      await reach(page, 5540)
      await input.release()
      await input.punch()
      await input.holdRight()
      await snap('market-chase')
    }
    if (!full) await reach(page, 5360)
    await jump(5840, '摊位')
    await high(5950)
    await jump(6940, '石板路')
    await jump(7320, '摊位')
    await reach(page, 7900)
    await jump(8390, '摊位')
    await reach(page, 9110)
    await jump(9560, '摊位')
    await high(9670)
    await reach(page, 10430)
    await jump(10705, '木箱')
    await jump(11020, '瓦屋顶')
    if (full) {
      await expect(page.locator('#ending')).toBeVisible()
      await input.release()
      await press('#score')
    }
    await expect(page.locator('#result')).toBeVisible()
    if (!full) await input.release()
    await expect(page.locator('#stars .earned')).toHaveCount(full ? 3 : 1)
    if (full) await expect(page.locator('#discoveries')).toContainText('一次逃脱')
    await expect(page.locator('#challenge')).toBeHidden()
    await expect(page.locator('#next')).toContainText('屋顶上的猫')
    await snap('market-result')
    await press('#again')
    await landOn(page, '石板路')
    await expect(page.locator('#count')).toHaveText('0/12')
    await expect(page.locator('#mischief')).not.toHaveClass(/done/)
    await press('#back')
    await waitForHomeMusic(page)
    await page.reload()
    await press('#open-career')
    await press('#switch-act')
    await expect(page.locator('#career-totals')).toContainText(full ? '3/15' : '1/15')
    await expect(page.locator('#case-list button').last()).toBeEnabled()
    await press('#close-career')
    await press('#open-gallery')
    await press('#prints button:has-text("灯火里的烤鱼")')
    await expect(page.locator('#photo-title')).toHaveText('灯火里的烤鱼')
    await snap('market-photo')
  })
}

test('医院呼叫铃取钥匙，夜市被追上后从巷口重跑', async ({ page, hasTouch }) => {
  test.setTimeout(85000)
  const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
  await page.goto('./?level=8')
  await press('#clinic')
  const input = await controls(page, hasTouch)
  await landOn(page, '医院地砖')
  await input.holdRight()
  await reach(page, 450)
  await input.crawl()
  await reach(page, 883)
  await input.stand()
  await reach(page, 1430)
  await reach(page, 1910)
  await input.release()
  await input.punch()
  await input.holdRight()
  await reach(page, 2610)
  await reach(page, 3250)
  await reach(page, 3600)
  await input.release()
  await expect(page.locator('#socks')).toContainText('钥匙')
  await press('#back')
  await waitForHomeMusic(page)
  await page.goto('./?level=9')
  await press('#market')
  await landOn(page, '石板路')
  await input.holdRight()
  for (const x of [445, 1720, 2660, 2890]) {
    await reach(page, x)
    await input.jump(true)
    await landOn(page, x === 2660 ? '石板路' : '摊位')
    if (x === 445) await reach(page, 1140)
    if (x === 1720) await reach(page, 2280)
  }
  await reach(page, 3150)
  await input.release()
  await input.punch()
  await input.holdRight()
  await reach(page, 3900)
  await reach(page, 4590)
  await input.release()
  const count = await page.locator('#count').textContent()
  await reach(page, 4250, true)
  await landOn(page, '石板路')
  await expect(page.locator('#count')).toHaveText(count!)
  await expect(page.locator('#mischief')).not.toHaveClass(/done/)
  await input.holdRight()
  await reach(page, 4600)
  await input.release()
  await reach(page, 4250, true)
  await press('#retry')
  await landOn(page, '石板路')
  await expect(page.locator('#count')).toHaveText('0/12')
})

for (const full of [true, false]) {
  test('屋顶上的猫 · ' + (full ? '反光板、金爪与三星' : '拦截重试与静态结局'), async ({ page, hasTouch }, info) => {
    test.setTimeout(120000)
    const press = (id: string) => hasTouch ? page.locator(id).tap() : page.locator(id).click()
    const snap = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    if (!full) await page.emulateMedia({ reducedMotion: 'reduce' })
    if (full) await page.addInitScript(() => {
      const latest = Object.fromEntries(['parcel', 'suds', 'clinic', 'market'].map((id, i) =>
        [id, { loss: [327, 398, 520, 688][i], fish: 0, falls: 0, prank: true }]))
      localStorage.setItem('meowventure.save.v1', JSON.stringify({ version: 1, archive: { latest } }))
    })
    await page.goto('./?level=10')
    await press('#roof')
    const input = await controls(page, hasTouch)
    const jump = async (x: number, label: string) => {
      await reach(page, x)
      await input.jump(true)
      await landOn(page, label)
    }
    const mirror = async (x: number) => {
      await reach(page, x - 85)
      await input.release()
      await input.punch()
      await input.holdRight()
    }
    await landOn(page, '青瓦')
    await input.holdRight()
    if (full) await jump(550, '晾衣绳')
    await reach(page, 1200)
    await jump(1680, '水塔')
    await reach(page, 2700)
    if (full) {
      await jump(2980, '晾衣绳')
      await mirror(3520)
    }
    await reach(page, 3940)
    await input.crawl()
    await reach(page, 4000)
    await snap('roof-search')
    await input.stand()
    await jump(4440, '青瓦')
    await reach(page, 5550)
    if (!full) {
      await input.release()
      await reach(page, 5180, true)
      await landOn(page, '青瓦')
      await input.holdRight()
    }
    if (full) await jump(5700, '晾衣绳')
    await reach(page, 6370)
    await reach(page, 6960)
    await input.crawl()
    await reach(page, 7010)
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await expect(page.locator('#pause')).toBeVisible()
    await input.release()
    if (!hasTouch) await input.stand()
    await press('#resume')
    await expect(page.locator('#room')).toHaveClass(/flat/)
    await input.holdRight()
    await jump(7470, '水塔')
    await jump(8300, '青瓦')
    if (full) await jump(8750, '晾衣绳')
    await reach(page, 9500)
    await reach(page, 9660)
    await input.crawl()
    await reach(page, 9730)
    await input.stand()
    await jump(9990, '水塔')
    if (full) {
      await jump(10900, '晾衣绳')
      await mirror(11450)
      await expect(page.locator('#mischief')).toHaveClass(/done/)
      await reach(page, 11650)
      await snap('roof-decoy')
    } else await reach(page, 11200)
    await jump(12220, '窗台')
    await expect(page.locator('#ending')).toBeVisible()
    await input.release()
    const time = await page.locator('#time').getAttribute('datetime')
    await expect(page.locator('#new-box')).toBeVisible({ timeout: 12000 })
    expect(await page.locator('#time').getAttribute('datetime')).toBe(time)
    await expect(page.locator('#ending')).toHaveAccessibleDescription(full ?
      /5\/5 关.*¥3004.*5 家.*12 条.*0 次.*城市传说/ : /1\/5 关.*0 家.*1 次.*离家出走的小猫/)
    await snap('bill')
    await press('#new-box')
    await expect(page.locator('#epilogue')).toContainText('收件人')
    await snap('box')
    await press('#score')
    await expect(page.locator('#stars .earned')).toHaveCount(full ? 3 : 1)
    await expect(page.locator('#next')).toBeHidden()
    if (full) await expect(page.locator('#discoveries')).toContainText('雨夜无伤')
    await snap('roof-result')
    await press('#again')
    await landOn(page, '青瓦')
    await expect(page.locator('#count')).toHaveText('0/12')
    await expect(page.locator('#new-box')).toHaveCount(0)
    await press('#back')
    await press('#open-gallery')
    await press('#prints button:has-text("窗边等你")')
    await snap('roof-photo')
  })
}
