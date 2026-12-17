import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import cars from '../src/cars.json' with { type: 'json' }

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
async function waitForCar(page) {
  await page.waitForFunction(
    () => document.querySelector('#khoi-nguon')?.dataset.mode === 'complete',
    undefined,
    { timeout: 25000 },
  )
}
async function checkShowroom(page) {
  await page.waitForSelector('#khoi-nguon', {
    state: 'detached',
    timeout: 5000,
  })
  assert.equal(await page.evaluate(() => scrollY), 0)
  assert.equal(await page.locator('.moving-car').count(), 0)
  assert.equal(await page.locator('#vehicle img').isVisible(), true)
  assert.equal(new URL(page.url()).hash, '#tong-quan')
  await page.mouse.wheel(0, -4000)
  await page.keyboard.press('Home')
  assert.equal(await page.evaluate(() => scrollY), 0)
}

async function checkReplay(page, action) {
  const start = await page.evaluate(() => performance.timeOrigin)
  await Promise.all([
    page.waitForEvent('domcontentloaded', { timeout: 7000 }),
    action(),
  ])
  assert.notEqual(await page.evaluate(() => performance.timeOrigin), start)
  assert.equal(new URL(page.url()).hash, '')
  await page.waitForSelector('html.arriving #khoi-nguon[data-mode=ready]')
  assert.equal(await page.evaluate(() => scrollY), 0)
  await page.mouse.wheel(0, 270)
  await page.waitForSelector('#khoi-nguon[data-mode=forming]', {
    timeout: 5000,
  })
}

let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#vehicle img')
  for (const car of cars) {
    await page
      .locator('#models [data-id="' + car.id + '"]')
      .evaluate((b) => b.click())
    const name = await page.locator('h1').textContent()
    assert.equal(name.replaceAll('\u00a0', ' '), car.name)
    const paints = page.locator('#swatches button')
    assert.equal(await paints.count(), car.colors.length)
    for (let i = 0; i < Math.max(1, car.colors.length); i++) {
      if (car.colors.length) await paints.nth(i).click()
      await page.waitForFunction(
        (suffix) =>
          document.querySelector('#vehicle img')?.src.endsWith(suffix),
        '/' + car.id + '-' + i + '.webp',
        { timeout: 3000 },
      )
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('.hamburger')
  await page.click('.menu [data-action="models"]')
  await page.click('.grid [data-id="vf7"]')
  await page.click('[data-action="expand"]')
  await page.click('.zoom-colors [data-color="3"]')
  await page.keyboard.press('Escape')
  await page.reload()
  await page.waitForSelector('#vehicle img')
  assert.equal(await page.locator('#shade').textContent(), 'Solar Ruby')
  await page.click('[data-action="details"]')
  await page.click('.details [data-action="quote"]')
  const draft = await page.locator('a[href^="mailto:"]').getAttribute('href')
  assert.match(decodeURIComponent(draft), /VF 7 màu Solar Ruby/)
  await page.keyboard.press('Escape')
  await page.click('.hamburger')
  await page.click('.menu [data-action="compare"]')
  await page.selectOption('select:nth-child(2)', 'vf9')
  assert.match(await page.locator('#results').textContent(), /WLTP/)
  await page.click('#results [data-id="vf9"]')
  assert.equal(await page.locator('h1').textContent(), 'VF 9')
  assert.equal(await page.locator('#intro').count(), 0)
  await page.click('#chapters [data-part="1"]')
  assert.equal(await page.locator('.chapter h3').innerText(), 'Thân xe')
  assert.equal(
    await page
      .locator('#cong-nghe')
      .evaluate((el) => el.offsetHeight <= innerHeight),
    true,
  )
  const motion = await browser.newPage({
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  motion.on('pageerror', (error) => errors.push(error.message))
  await motion.route('**/vf7-3.webp', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 520))
    await route.continue()
  })
  await motion.goto(server.resolvedUrls.local[0])
  await motion.waitForSelector('#vehicle img')
  await motion.waitForSelector('#intro', { state: 'hidden', timeout: 4000 })
  // Wheel inertia, keyboard navigation and a second scroll cannot escape
  // during formation. Once fully assembled, the car lands without another input.
  assert.equal(
    await motion.locator('video,audio,.watch,.restart,.film-bar').count(),
    0,
  )
  assert.equal(
    await motion.locator('#khoi-nguon').getAttribute('data-flat'),
    null,
  )
  await motion.mouse.wheel(0, 3900)
  await motion.waitForSelector('#khoi-nguon[data-mode=forming]')
  for (const key of ['End', 'PageDown', 'ArrowDown']) {
    await motion.waitForTimeout(450)
    await motion.mouse.wheel(0, 5000)
    await motion.keyboard.press(key)
    assert.equal(await motion.evaluate(() => window.scrollY), 0)
    assert.equal(
      await motion.locator('#tong-quan').evaluate((el) => el.inert),
      true,
    )
  }
  await waitForCar(motion)
  assert.equal(await motion.evaluate(() => scrollY), 0)
  assert.equal(await motion.locator('.formed-car').isVisible(), true)
  await motion.waitForFunction(
    () =>
      Math.abs(
        document.querySelector('#tong-quan').getBoundingClientRect().top -
          document.querySelector('header').offsetHeight,
      ) < 2,
  )
  await checkShowroom(motion)
  assert.equal(await motion.locator('h1').innerText(), 'VF 9')
  assert.equal(await motion.locator('#shade').innerText(), 'Jet Black')
  await motion.click('#models [data-id=vf7]')
  for (const shade of [3, 2, 4, 0]) {
    await motion.click('[data-color="' + shade + '"]')
    await motion.waitForTimeout(85)
  }
  await motion.waitForTimeout(1200)
  assert.equal(await motion.locator('#vehicle img').count(), 1)
  assert.match(
    await motion.locator('#vehicle img').getAttribute('src'),
    /vf7-0.webp/,
  )
  await motion.click('[data-action="quote"]')
  await motion.click('.copy-link')
  await motion.getByText('Đã sao chép liên kết').waitFor({ timeout: 3000 })
  const link = await motion.evaluate(() => navigator.clipboard.readText())
  assert.match(link, /xe=vf7&mau=0/)
  await motion.keyboard.press('Escape')
  await checkReplay(motion, () => motion.goBack())
  await motion.goto(link)
  assert.equal(await motion.locator('#khoi-nguon').count(), 0)
  await motion.waitForSelector('#vehicle img')
  assert.equal(await motion.locator('#shade').textContent(), 'Infinity Blanc')
  // Jump deterministically along the real scroll track, including the return trip.
  const scrollStep = async (step) => {
    await motion.evaluate((step) => {
      const section = document.querySelector('#cong-nghe')
      window.scrollTo({
        top:
          section.offsetTop +
          ((section.offsetHeight - window.innerHeight) * step) / 5,
        behavior: 'instant',
      })
    }, step)
    await motion.waitForFunction(
      (step) =>
        document.querySelector('[data-part="' + step + '"]').ariaPressed ===
          'true' && +document.querySelector('.chapter').style.opacity > 0.98,
      step,
      { timeout: 8500 },
    )
  }
  await scrollStep(0)
  await motion.waitForFunction(
    () => document.querySelector('.chassis').hidden,
    undefined,
    { timeout: 8000 },
  )
  const shell = motion.locator('#shell-layer')
  const start = await shell.getAttribute('transform')
  await scrollStep(1)
  assert.notEqual(await shell.getAttribute('transform'), start)
  for (const step of [2, 3, 4]) {
    await scrollStep(step)
    assert.equal(
      await motion.locator('.bodywork').evaluate((el) => el.style.opacity),
      '0',
    )
    assert.match(
      await motion.locator('.leader path').getAttribute('d'),
      /^M[0-9.]+ [0-9.]+ L/,
    )
  }
  await scrollStep(5)
  assert.equal(await motion.locator('#tech-drive').isVisible(), true)
  await scrollStep(0)
  assert.equal(await shell.getAttribute('transform'), start)
  await motion.setViewportSize({ width: 390, height: 844 })
  await motion.waitForTimeout(450)
  await scrollStep(0)
  await motion.click('[data-part="3"]')
  await motion.waitForSelector('[data-part="3"][aria-pressed=true]', {
    timeout: 8000,
  })
  await motion.waitForFunction(
    () => document.querySelector('.chapter').style.opacity === '1',
  )
  assert.equal(await motion.locator('.chapter h3').innerText(), 'Mô-tơ điện')
  await motion.setViewportSize({ width: 844, height: 390 })
  await motion.waitForTimeout(500)
  await scrollStep(4)
  assert.equal(
    await motion.evaluate(() => document.body.scrollWidth <= window.innerWidth),
    true,
  )
  await motion.click('.tech-head a')
  await motion.waitForFunction(
    () => document.querySelector('#hoi-dap').getBoundingClientRect().top < 5,
  )
  const fallback = await browser.newPage({
    viewport: { width: 375, height: 667 },
  })
  fallback.on('pageerror', (error) => errors.push(error.message))
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...options)
    }
  })
  await fallback.goto(server.resolvedUrls.local[0] + '#cong-nghe')
  assert.equal(await fallback.locator('#intro').count(), 0)
  await fallback.click('[data-part="2"]')
  await fallback.waitForSelector('[data-part="2"][aria-pressed=true]')
  assert.equal(await fallback.locator('.chassis').isVisible(), true)
  // A touch starting mid-animation cannot unlock the page even if it ends later.
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  phone.on('pageerror', (error) => errors.push(error.message))
  await phone.goto(server.resolvedUrls.local[0])
  await phone.waitForSelector('#intro', { state: 'hidden' })
  const input = await phone.context().newCDPSession(phone)
  async function swipeUp() {
    for (const y of [670, 612, 535, 393, 300, 220]) {
      await input.send('Input.dispatchTouchEvent', {
        type: y === 670 ? 'touchStart' : 'touchMove',
        touchPoints: [{ x: 230, y }],
      })
    }
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
  }
  await swipeUp()
  await phone.waitForSelector('#khoi-nguon[data-mode=forming]', {
    timeout: 5000,
  })
  await phone.waitForTimeout(620)
  await swipeUp()
  await swipeUp()
  assert.equal(await phone.evaluate(() => scrollY), 0)
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 205, y: 670 }],
  })
  await waitForCar(phone)
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: 205, y: 22 }],
  })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  assert.equal(await phone.evaluate(() => scrollY), 0)
  assert.equal(
    await phone.locator('#tong-quan').evaluate((el) => el.inert),
    true,
  )
  // A short swipe starts moving the car before the finger is lifted.
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 170, y: 500 }],
  })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: 170, y: 480 }],
  })
  await phone.waitForFunction(
    () =>
      document.querySelector('#tong-quan').getBoundingClientRect().top <
      innerHeight - 2,
    undefined,
    { timeout: 250 },
  )
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await phone.waitForFunction(
    () =>
      Math.abs(
        document.querySelector('#tong-quan').getBoundingClientRect().top - 66,
      ) < 2,
    {},
    { timeout: 5000 },
  )
  await checkShowroom(phone)
  await phone.click('#models [data-id=vf7]')
  await checkReplay(phone, () => phone.tap('header .brand'))
  await waitForCar(phone)
  await phone.touchscreen.tap(190, 430)
  await phone.waitForSelector('#khoi-nguon[data-mode=crossing]', {
    timeout: 250,
  })
  await checkShowroom(phone)
  await phone.close()
  assert.deepEqual(errors, [])
  console.log(
    'Đã kiểm tra hiệu ứng VF 9, khóa cuộn, vuốt mạnh, mẫu xe, màu sơn, cấu hình chia sẻ, báo giá, so sánh và linh kiện.',
  )
} finally {
  await browser?.close()
  await server.close()
}
