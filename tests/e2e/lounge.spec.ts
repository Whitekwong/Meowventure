import { expect, test as base } from '@playwright/test'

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

test('从首页进入客厅，验证地面和脚凳的碰撞并重新进入', async ({ page, hasTouch }, info) => {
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
  await expect(page.getByRole('heading', { name: '客厅 · 测试场景' })).toBeVisible()
  await expect(landing).toHaveText('橘猫已落在地面上')
  await capture('floor')
  await press('切换落点')
  await expect(landing).toHaveText('橘猫已落在脚凳上')
  await capture('stool')

  if (hasTouch) {
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByText('请横屏游玩')).toBeVisible()
    await page.setViewportSize({ width: 844, height: 390 })
  } else {
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  }
  await expect(page.getByRole('button', { name: '继续游戏' })).toBeVisible()
  await press('继续游戏')
  await press('切换落点')
  await expect(landing).toHaveText('橘猫已落在地面上')
  await press('返回首页')
  await expect(start).toBeVisible()
  await press('开始冒险')
  await expect(landing).toHaveText('橘猫已落在地面上')
  await press('切换落点')
  await expect(landing).toHaveText('橘猫已落在脚凳上')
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
    await activate('切换落点')
    await expect(page.locator('#landing')).toHaveText('橘猫已落在脚凳上')
  }

  await page.setViewportSize({ width: 844, height: 390 })
  if (!hasTouch) await activate('继续游戏')
  const box = (await page.locator('canvas').boundingBox())!
  expect(box.width / box.height).toBeCloseTo(16 / 9)
  await expect(page.locator('canvas')).toBeInViewport({ ratio: 0.99 })
  await activate('返回首页')
  await expect(start).toBeVisible()
})
