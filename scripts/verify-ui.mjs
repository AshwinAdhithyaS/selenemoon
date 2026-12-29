import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const baseURL = process.env.SELENE_URL ?? 'http://127.0.0.1:4173/'
const modules = [
  ['Lunar atlas', 'Lunar atlas'],
  ['Deep interior', 'Beneath the regolith'],
  ['Orbital mechanics', 'Earth, Moon, Sun'],
  ['Mission archive', 'Mission archive'],
  ['Physics laboratory', 'Physics laboratory'],
  ['Field notes', 'Field notes'],
]

await mkdir('artifacts/selene', { recursive: true })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const consoleErrors = []
const pageErrors = []
const failedRequests = []

page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => pageErrors.push(error.message))
page.on('requestfailed', (request) => failedRequests.push(`${request.url()} :: ${request.failure()?.errorText ?? 'failed'}`))
page.on('response', (response) => {
  if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`)
})

await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 30_000 })
await page.waitForTimeout(3500)

const desktopCanvas = await page.locator('canvas').count()
const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
await page.screenshot({ path: 'artifacts/selene/desktop-atlas.png', fullPage: true })

const moduleResults = []
for (const [navName, heading] of modules) {
  const navButton = page.locator('.rail-item').filter({ hasText: navName }).first()
  await navButton.click()
  await page.waitForTimeout(350)
  const headingVisible = await page.getByText(heading, { exact: true }).first().isVisible().catch(() => false)
  moduleResults.push({ navName, headingVisible })
  await page.waitForTimeout(250)
}

await page.locator('.rail-item').filter({ hasText: 'Lunar atlas' }).first().click()
await page.getByRole('button', { name: /LOLA elevation/i }).click()
await page.getByLabel('Search lunar features').fill('Tycho')
await page.locator('.feature-row').filter({ hasText: 'Tycho' }).first().click()
const tychoSelected = await page.getByText('SELECTED FEATURE', { exact: true }).isVisible().catch(() => false)
await page.screenshot({ path: 'artifacts/selene/desktop-feature-search.png', fullPage: true })

await page.setViewportSize({ width: 390, height: 844 })
await page.reload({ waitUntil: 'networkidle', timeout: 30_000 })
await page.waitForTimeout(3000)
await page.screenshot({ path: 'artifacts/selene/mobile-atlas.png', fullPage: true })
const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
await page.locator('.rail-item').nth(1).click()
await page.waitForTimeout(600)
const mobileInteriorVisible = await page.getByText('Beneath the regolith', { exact: true }).isVisible().catch(() => false)
await page.screenshot({ path: 'artifacts/selene/mobile-interior.png', fullPage: true })

await browser.close()

const failedModule = moduleResults.find((result) => !result.headingVisible)
const report = {
  baseURL,
  desktop: { canvasCount: desktopCanvas, horizontalOverflow: desktopOverflow },
  mobile: { horizontalOverflow: mobileOverflow, interiorVisible: mobileInteriorVisible },
  moduleResults,
  tychoSelected,
  consoleErrors,
  pageErrors,
  failedRequests,
}
console.log(JSON.stringify(report, null, 2))

if (desktopCanvas < 1) throw new Error('No WebGL canvas rendered')
if (desktopOverflow || mobileOverflow) throw new Error('Horizontal overflow detected')
if (failedModule) throw new Error(`Module heading missing: ${failedModule.navName}`)
if (!tychoSelected) throw new Error('Tycho feature selection did not open')
if (!mobileInteriorVisible) throw new Error('Mobile interior module did not render')
if (consoleErrors.length || pageErrors.length || failedRequests.length) {
  throw new Error('Runtime errors, console errors, or HTTP failures detected')
}
