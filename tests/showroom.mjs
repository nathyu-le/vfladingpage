import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import cars from '../src/cars.json' with { type: 'json' }

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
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
  await page.click('#markers [data-part="1"]')
  assert.equal(await page.locator('#desc-1').isVisible(), true)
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
  await motion.goto(link)
  await motion.waitForSelector('#vehicle img')
  assert.equal(await motion.locator('#shade').textContent(), 'Infinity Blanc')
  assert.deepEqual(errors, [])
  console.log(
    'Đã kiểm tra mẫu xe, màu sơn, cấu hình chia sẻ, báo giá, so sánh và linh kiện.',
  )
} finally {
  await browser?.close()
  await server.close()
}
