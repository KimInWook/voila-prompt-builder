import { test, expect, type Page } from '@playwright/test'

// 세 단계(적기 → 확인하기 → AI에 붙여 넣기)를 처음 쓰는 사람의 눈으로 따라간다 (handoff 2.3 · 2.4 · 2.5)

const AI_SERVICES = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Claude', url: 'https://claude.ai/new' },
  { name: 'Gemini', url: 'https://gemini.google.com/app' },
]

// 파일 내용은 쓰지 않는다. 이름만 시험한다.
const file = (name: string) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from('x') })

const consoleErrors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page, context }) => {
  // 외부 AI 사이트에는 실제로 접속하지 않는다
  await context.route(/^https:\/\/(chatgpt\.com|claude\.ai|gemini\.google\.com)\//, (route) =>
    route.fulfill({ body: 'blocked', contentType: 'text/plain' }),
  )
  const errors: string[] = []
  consoleErrors.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    // 사이트 아이콘(favicon)이 아직 없어 나는 404는 뺀다
    if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text())
  })
  await page.goto('/')
})

test.afterEach(async ({ page }) => {
  expect(consoleErrors.get(page), '콘솔 오류').toEqual([])
})

const heading = (page: Page) => page.locator('h1')
const prompt = (page: Page) => page.locator('pre.prompt')
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText())
const make = (page: Page) => page.getByRole('button', { name: 'AI에게 보낼 글 만들기' })
const toPaste = (page: Page) => page.getByRole('button', { name: '이 글을 AI에 붙여 넣으러 가기' })

test.describe('1단계 적기', () => {
  test('빈칸이나 공백만으로는 넘어가지 않고 안내한다', async ({ page }) => {
    await make(page).click()
    await expect(heading(page)).toContainText('맡기고 싶으세요')
    await expect(page.locator('#task-error')).toBeVisible()
    await expect(page.locator('#task')).toBeFocused()
    await expect(page.locator('#task')).toHaveAttribute('aria-invalid', 'true')

    await page.fill('#task', '   ')
    await make(page).click()
    await expect(heading(page)).toContainText('맡기고 싶으세요')

    await page.locator('#task').pressSequentially('가')
    await expect(page.locator('#task-error')).toBeHidden()
  })

  test('예시를 누르면 입력창이 채워진다', async ({ page }) => {
    await page.getByRole('button', { name: '손주 생일 카드에 쓸 짧은 글이 필요해요' }).click()
    await expect(page.locator('#task')).toHaveValue('손주 생일 카드에 쓸 짧은 글이 필요해요')
    await expect(page.locator('#task')).toBeFocused()
  })

  test('폼은 처음에 접혀 있고, 보기는 한 줄에 하나만 고르며 다시 누르면 풀린다', async ({ page }) => {
    await expect(page.locator('#audience')).toBeHidden()
    await page.locator('summary').click()
    const mail = page.locator('button.option', { hasText: '메일' })
    await mail.click()
    await expect(mail).toHaveAttribute('aria-pressed', 'true')
    await mail.click()
    await expect(mail).toHaveAttribute('aria-pressed', 'false')
    await page.locator('button.option', { hasText: '표' }).click()
    await page.locator('button.option', { hasText: '보고서' }).click()
    await expect(page.locator('button.option[aria-pressed="true"]')).toHaveCount(1)
  })

  test('파일 고르기 단추는 크고, 고른 파일 이름을 보여 준다', async ({ page }) => {
    await page.locator('summary').click()
    const button = page.locator('.file-button')
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button.click()])
    await chooser.setFiles([file('회의록.txt')])
    await expect(page.getByText('고른 파일:')).toContainText('회의록.txt')
    await expect(button).toContainText('다시 고르기')
  })
})

test.describe('2단계 확인하기', () => {
  test('적은 칸만 글에 들어가고, 되묻기 규칙이 들어간다', async ({ page }) => {
    await page.fill('#task', '손주 생일 카드에 쓸 짧은 글이 필요해요')
    await page.locator('summary').click()
    await page.fill('#audience', '손주')
    await page.locator('button.option', { hasText: '보고서' }).click()
    await page.locator('button.option', { hasText: '편하게' }).click()
    await page.fill('#must', '사랑해')
    await page.setInputFiles('#files', [file('보고서.xlsx'), file('회의록.txt')])
    await make(page).click()

    await expect(heading(page)).toContainText('만들어졌어요')
    await expect(heading(page)).toBeFocused()
    const text = await prompt(page).innerText()
    expect(text).toContain('[하고 싶은 일]\n손주 생일 카드에')
    expect(text).toContain('받는 사람(볼 사람): 손주')
    expect(text).toContain('결과 모양: 보고서')
    expect(text).toContain('말투: 편하게')
    expect(text).not.toContain('- 길이:')
    expect(text).toContain('[꼭 들어가야 할 내용]\n사랑해')
    expect(text).not.toContain('[참고할 내용]')
    expect(text).toContain('- 보고서.xlsx')
    expect(text).toContain('- 회의록.txt')
    for (const rule of ['한 번에 하나씩', '번호를 붙인 보기', '3개까지', '개인정보']) expect(text).toContain(rule)
  })

  test('복사만 하기 → 클립보드에 글 전체가 들어간다', async ({ page }) => {
    await page.fill('#task', '메일 쓰기')
    await make(page).click()
    await page.getByRole('button', { name: '복사만 하기' }).click()
    await expect(page.getByText('복사했어요. 쓰시는 AI 입력창에')).toBeVisible()
    expect(await clipboard(page)).toBe(await prompt(page).innerText())
  })

  test('고치러 돌아가면 적은 것이 그대로 있고, 폼에 적었으면 펼친 채다', async ({ page }) => {
    await page.fill('#task', '손주에게 카드')
    await page.locator('summary').click()
    await page.locator('button.option', { hasText: '편하게' }).click()
    await page.setInputFiles('#files', [file('보고서.xlsx')])
    await make(page).click()
    await page.getByRole('button', { name: '고치러 돌아가기' }).click()

    await expect(page.locator('#task')).toHaveValue('손주에게 카드')
    await expect(page.locator('details.more')).toHaveJSProperty('open', true)
    await expect(page.locator('button.option[aria-pressed="true"]')).toHaveCount(1)
    await expect(page.getByText('고른 파일:')).toContainText('보고서.xlsx')
  })

  test('폼에 아무것도 안 적었으면 돌아와도 접힌 채다', async ({ page }) => {
    await page.fill('#task', '메일 쓰기')
    await make(page).click()
    await page.getByRole('button', { name: '고치러 돌아가기' }).click()
    await expect(page.locator('details.more')).toHaveJSProperty('open', false)
  })
})

test.describe('3단계 AI에 붙여 넣기', () => {
  test.beforeEach(async ({ page }) => {
    await page.fill('#task', '회의 내용을 정리하고 싶어요')
    await make(page).click()
  })

  for (const ai of AI_SERVICES) {
    test(`${ai.name} 열기 → 새 창이 열리고 글이 복사된다`, async ({ page, context }) => {
      const text = await prompt(page).innerText()
      await toPaste(page).click()
      await expect(heading(page)).toContainText('AI를 눌러')

      const link = page.locator('a.service', { hasText: ai.name })
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      // 주소에 글을 담지 않는다 (handoff 2.5)
      await expect(link).toHaveAttribute('href', ai.url)

      const [popup] = await Promise.all([context.waitForEvent('page'), link.click()])
      expect(popup.url()).toBe(ai.url)
      await popup.close()

      await expect(page.getByText(`복사했어요. ${ai.name} 창에서`)).toBeVisible()
      expect(await clipboard(page)).toBe(text)
    })
  }

  test('파일을 고르지 않았으면 파일 올리기 안내가 없다', async ({ page }) => {
    await toPaste(page).click()
    await expect(page.getByText('파일을 올리세요')).toHaveCount(0)
  })

  test('처음부터 다시 → 입력이 비워진다', async ({ page }) => {
    await toPaste(page).click()
    await page.getByRole('button', { name: '처음부터 다시' }).click()
    await expect(heading(page)).toContainText('맡기고 싶으세요')
    await expect(page.locator('#task')).toHaveValue('')
  })
})

test('파일을 골랐으면 3단계에 파일 올리기 안내가 나온다', async ({ page }) => {
  await page.fill('#task', '보고서 요약')
  await page.locator('summary').click()
  await page.setInputFiles('#files', [file('보고서.xlsx')])
  await make(page).click()
  await toPaste(page).click()
  await expect(page.locator('.guide')).toContainText('파일을 올리세요: 보고서.xlsx')
})

test('복사가 안 되는 환경에서는 오류를 안내한다', async ({ page }) => {
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('denied'))
    document.execCommand = () => false
  })
  await page.fill('#task', '메일 쓰기')
  await make(page).click()
  await page.getByRole('button', { name: '복사만 하기' }).click()
  await expect(page.getByText('복사가 안 됐어요')).toBeVisible()

  await toPaste(page).click()
  await page.getByRole('button', { name: /다른 AI를 써요/ }).click()
  await expect(page.getByText('복사가 안 됐어요')).toBeVisible()
  await expect(page.getByText('복사했어요.')).toHaveCount(0)
})

test('키보드만으로 2단계까지 갈 수 있고, 초점 테두리가 보인다', async ({ page }) => {
  await page.keyboard.press('Tab')
  await expect(page.locator('#task')).toBeFocused()
  await page.keyboard.type('키보드로만 써 봐요')

  let reached = false
  for (let i = 0; i < 10 && !reached; i++) {
    await page.keyboard.press('Tab')
    reached = await page.evaluate(() => document.activeElement?.classList.contains('primary') ?? false)
  }
  expect(reached, 'Tab으로 만들기 단추 도달').toBe(true)
  await page.keyboard.press('Enter')
  await expect(heading(page)).toContainText('만들어졌어요')

  await page.locator('button.primary').focus()
  const outline = await page.locator('button.primary').evaluate((el) => getComputedStyle(el).outlineStyle)
  expect(outline).not.toBe('none')
})

for (const width of [320, 390]) {
  test(`${width}px 화면: 가로로 넘치지 않고, 누르는 곳은 44px 이상이다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    const smallTargets = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('button, a')]
          .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44)
          .map((e) => e.textContent?.trim()),
      )

    await page.locator('summary').click()
    expect(await overflow(), '1단계 넘침').toBe(false)
    expect(await smallTargets(), '1단계 작은 단추').toEqual([])

    await page.fill('#task', '아주아주긴단어'.repeat(20))
    await make(page).click()
    expect(await overflow(), '2단계 넘침').toBe(false)
    expect(await smallTargets(), '2단계 작은 단추').toEqual([])

    await toPaste(page).click()
    expect(await overflow(), '3단계 넘침').toBe(false)
    expect(await smallTargets(), '3단계 작은 단추').toEqual([])
  })
}

test('머리글에 제품 이름과 한국어 설명이 보인다', async ({ page }) => {
  await expect(page.locator('.brand .name span')).toHaveText(['Voilà!', 'Prompt Builder'])
  await expect(page.locator('.brand .tagline')).toHaveText('AI에게 보낼 글을 만들어 드려요')
})
