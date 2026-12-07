import { test, expect, type Page } from '@playwright/test'
import { buildPrompt } from '../src/lib/buildPrompt'
import { aiTestCases } from './fixtures/aiTestCases'

// 세 AI에 넣어 볼 글 넷(handoff 2.7)을 화면에서 직접 만들어 본다.
// 화면에서 나온 글 · 복사된 글이 buildPrompt로 뽑은 글(.claude/plans/ai-test/*.txt)과 한 글자도 다르지 않아야 한다.

const file = (name: string) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from('x') })

const consoleErrors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  consoleErrors.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/')
})

test.afterEach(async ({ page }) => {
  expect(consoleErrors.get(page), '콘솔 오류').toEqual([])
})

for (const c of aiTestCases) {
  test(`${c.title} → 화면 글 · 복사한 글이 buildPrompt와 같다`, async ({ page }) => {
    const { input } = c
    await page.fill('#task', input.task)

    const usesForm = Boolean(
      input.audience || input.format || input.length || input.tone || input.reference || input.mustInclude || input.fileNames.length,
    )
    if (usesForm) await page.locator('summary').click()
    if (input.audience) await page.fill('#audience', input.audience)
    for (const choice of [input.format, input.length, input.tone])
      if (choice) await page.locator('button.option', { hasText: choice }).click()
    if (input.reference) await page.fill('#reference', input.reference)
    if (input.mustInclude) await page.fill('#must', input.mustInclude)
    if (input.fileNames.length) await page.setInputFiles('#files', input.fileNames.map(file))

    await page.getByRole('button', { name: 'AI에게 보낼 글 만들기' }).click()

    // 네 입력 모두 민감정보에 걸리지 않으므로, 확인 창 없이 바로 2단계로 간다
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.locator('h1')).toContainText('만들어졌어요')

    const expected = buildPrompt(input)
    expect(await page.locator('pre.prompt').innerText()).toBe(expected)

    await page.getByRole('button', { name: '복사만 하기' }).click()
    await expect(page.locator('#main').getByText('복사했어요. 쓰시는 AI 입력창에')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected)
  })
}
