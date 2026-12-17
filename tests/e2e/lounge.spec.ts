import { expect, test as base, type Page } from '@playwright/test'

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
  return {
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
    async release() {
      if (right) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      else await page.keyboard.up('ArrowRight')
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
  await expect(page.getByRole('heading', { name: '跳上沙发' })).toBeVisible()
  await expect(landing).toHaveText('橘猫已落在地面上')
  await capture('floor')
  const actions = await controls(page, hasTouch)
  await actions.holdRight()
  for (const [name, asset] of [['脚凳', 'stool'], ['矮柜', 'cabinet'], ['沙发', 'sofa']] as const) {
    await actions.jump(true)
    await expect(landing).toHaveText(`橘猫已落在${name}上`)
    await capture(asset)
  }
  await expect(page.getByRole('heading', { name: '练习完成' })).toBeVisible()
  await expect(page.locator('#steps .reached')).toHaveCount(3)
  await actions.release()
  await press('重试')
  await expect(landing).toHaveText('橘猫已落在地面上')
  await expect(page.locator('#steps .reached')).toHaveCount(0)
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
  await expect(landing).toHaveText('橘猫已落在地面上')
  if (!hasTouch) await actions.release()
  await press('返回首页')
  await expect(start).toBeVisible()
  await press('开始冒险')
  await expect(landing).toHaveText('橘猫已落在地面上')
  await actions.holdRight()
  await actions.jump(true)
  await expect(landing).toHaveText('橘猫已落在脚凳上')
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
  await expect(page.locator('#landing')).toHaveText('橘猫已落在地面上')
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
  await expect(page.locator('#landing')).toHaveText('橘猫已落在地面上')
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
    await expect(page.locator('#landing')).toHaveText('橘猫已落在脚凳上')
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
  await expect(landing).toHaveText('橘猫已落在地面上')
  const actions = await controls(page, hasTouch)
  await actions.holdRight()
  await actions.jump(true)
  await expect(landing).toHaveText('橘猫已落在脚凳上')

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
  await expect(landing).toHaveText('橘猫已落在脚凳上')
  if (hasTouch) {
    const session = await page.context().newCDPSession(page)
    const box = (await page.getByRole('button', { name: '向左' }).boundingBox())!
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    })
    await expect(landing).toHaveText('橘猫已落在地面上')
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect(page.locator('#pad .pressed')).toHaveCount(0)
  } else {
    await page.keyboard.down('a')
    await expect(landing).toHaveText('橘猫已落在地面上')
    await page.keyboard.up('a')
  }
})
