import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// 웹 접근성 — 전맹(화면 낭독기) + 저시력(확대 · 대비). 기준은 KWCAG 2.2(.claude/plans/accessibility.md)
// KWCAG 2.2는 WCAG 2.1 AA와 거의 같아, axe는 그 규칙으로 검사한다.

test.beforeEach(async ({ page, context }) => {
  // 외부 AI 사이트에는 실제로 접속하지 않는다
  await context.route(/^https:\/\/(chatgpt\.com|claude\.ai|gemini\.google\.com)\//, (route) =>
    route.fulfill({ body: 'blocked', contentType: 'text/plain' }),
  )
  // 흘러나오는 글자 · 깜빡임이 검사 도중에 바뀌지 않게
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

async function expectNoViolations(page: Page, where: string) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const found = result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
  expect(found, `${where} 접근성 위반`).toEqual([])
}

const task = (page: Page) => page.getByRole('textbox', { name: '하고 싶은 일' })
const make = (page: Page) => page.getByRole('button', { name: 'AI에게 보낼 글 만들기' })
const toPaste = (page: Page) => page.getByRole('button', { name: '이 글을 AI에 붙여 넣으러 가기' })

test.describe('axe 자동 검사', () => {
  test('본 화면 세 단계 · 개인정보 확인 창', async ({ page }) => {
    await page.goto('/')
    await expectNoViolations(page, '1단계')
    await page.getByText('더 자세히 적기').click()
    await expectNoViolations(page, '1단계 더 자세히')

    await task(page).fill('010-1234-5678 번호로 회의 안내 문자를 보내고 싶어요')
    await make(page).click()
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await expectNoViolations(page, '개인정보 확인 창')

    await page.getByRole('button', { name: '모두 바꾸고 계속하기' }).click()
    await expectNoViolations(page, '2단계')
    await page.getByRole('button', { name: '복사만 하기' }).click()
    await expectNoViolations(page, '2단계 복사 뒤')

    await toPaste(page).click()
    await page.getByRole('button', { name: /다른 AI를 써요/ }).click()
    await expectNoViolations(page, '3단계')
  })

  test('연습 한 판 — 흐린 곳까지', async ({ page }) => {
    await page.goto('/practice')
    await expectNoViolations(page, '연습 고르기')
    await page.getByRole('button', { name: /손주 생일 카드/ }).click()
    // '하고 싶은 일' 칸을 비추고 나머지는 흐린 상태
    await expect(page.locator('.tut-ring')).toHaveCount(1)
    await expectNoViolations(page, '연습 1단계(흐림)')
  })

  test('연습용 AI 창', async ({ page }) => {
    await page.goto('/practice/ai?ex=card')
    await expectNoViolations(page, '연습용 AI')
  })
})

test.describe('화면 낭독기', () => {
  test('탭 제목이 단계마다 바뀐다', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('1/3 적기 — Voilà Prompt Builder')
    await task(page).fill('회의 안내 문자를 보내고 싶어요')
    await make(page).click()
    await expect(page).toHaveTitle('2/3 확인하기 — Voilà Prompt Builder')
    await toPaste(page).click()
    await expect(page).toHaveTitle('3/3 AI에 붙여 넣기 — Voilà Prompt Builder')

    await page.goto('/practice')
    await expect(page).toHaveTitle('연습 중 · 연습할 일 고르기 — Voilà Prompt Builder')
  })

  test('본문 바로가기: Tab 한 번에 나오고, 누르면 제목으로 간다. 적은 글은 그대로', async ({ page }) => {
    await page.goto('/')
    // 페이지에 들어와 처음 누르는 Tab
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: '본문 바로가기' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await task(page).fill('회의 안내 문자')
    await skip.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('h1')).toBeFocused()
    expect(new URL(page.url()).hash).toBe('')
    await expect(task(page)).toHaveValue('회의 안내 문자')
  })

  test("AI 열기 링크는 '새 창'으로 열린다고 읽힌다", async ({ page }) => {
    await page.goto('/')
    await task(page).fill('회의 안내 문자를 보내고 싶어요')
    await make(page).click()
    await toPaste(page).click()
    for (const name of ['ChatGPT', 'Claude', 'Gemini']) {
      await expect(page.getByRole('link', { name: `${name} 열기 (새 창)` })).toBeVisible()
    }
    // 낭독기용 붙여 넣기 안내는 있지만 화면에는 보이지 않는다
    const hint = page.getByText('화면 낭독기를 쓰시면')
    await expect(hint).toHaveCount(1)
    await expect(hint).toHaveClass(/sr-only/)
  })

  test('복사하면 낭독기 알림 칸에 알린다', async ({ page }) => {
    await page.goto('/')
    // 알림 칸은 처음부터 있다(새로 생기면 읽히지 않을 수 있다)
    await expect(page.getByTestId('announce-polite')).toBeAttached()
    await task(page).fill('회의 안내 문자를 보내고 싶어요')
    await make(page).click()
    await page.getByRole('button', { name: '복사만 하기' }).click()
    await expect(page.getByTestId('announce-polite')).toHaveText('복사했어요. 쓰시는 AI 입력창에 붙여 넣으세요.')
  })

  test('연습 안내는 색 · 위치가 아니라 단추 이름으로 가리킨다', async ({ page }) => {
    await page.goto('/practice')
    await page.getByRole('button', { name: /손주 생일 카드/ }).click()
    await page.getByRole('button', { name: '알겠어요' }).click()
    await page.getByRole('button', { name: '알겠어요' }).click()
    await expect(page.getByTestId('announce-polite')).toHaveText(/「AI에게 보낼 글 만들기」 단추/)
  })
})

test.describe('키보드만으로', () => {
  /** Tab을 눌러 이름이 맞는 것에 초점이 갈 때까지 간다 */
  async function tabTo(page: Page, name: string | RegExp) {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      const label = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        return el ? (el.getAttribute('aria-label') ?? el.innerText ?? '').trim() : ''
      })
      if (typeof name === 'string' ? label === name : name.test(label)) return
    }
    throw new Error(`Tab으로 '${name}'에 닿지 못했어요`)
  }

  test('적기 → 확인하기 → 복사까지 마우스 없이', async ({ page }) => {
    await page.goto('/')
    await task(page).focus()
    await page.keyboard.type('회의 안내 문자를 보내고 싶어요')
    await tabTo(page, 'AI에게 보낼 글 만들기')
    await page.keyboard.press('Enter')
    await expect(page.locator('h1')).toBeFocused()
    await tabTo(page, '이 글을 AI에 붙여 넣으러 가기')
    await page.keyboard.press('Enter')
    await expect(page.locator('h1')).toHaveText('쓰시는 AI를 눌러 주세요')
    await tabTo(page, /다른 AI를 써요/)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('announce-polite')).toHaveText(/복사했어요/)
  })
})

test.describe('저시력', () => {
  test('입력 칸 · 흰 단추 테두리는 흰 바탕과 3:1 이상(#767676)', async ({ page }) => {
    await page.goto('/')
    await expect(task(page)).toHaveCSS('border-top-color', 'rgb(118, 118, 118)')
    await expect(page.getByRole('button', { name: /손주 생일 카드/ })).toHaveCSS('border-top-color', 'rgb(118, 118, 118)')
    await page.getByText('더 자세히 적기').click()
    await expect(page.getByRole('button', { name: '파일 고르기' })).toHaveCSS('border-top-color', 'rgb(118, 118, 118)')
    await expect(page.getByRole('button', { name: '메일', exact: true })).toHaveCSS('border-top-color', 'rgb(118, 118, 118)')
  })

  // 320px 폭 = 1280px 화면을 400% 확대한 것과 같다. 200% 확대는 그 안에 들어간다
  test('320px 폭에서 어느 단계도 가로로 넘치지 않는다', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    const noOverflow = async (where: string) => {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(over, `${where} 가로 넘침(px)`).toBeLessThanOrEqual(0)
    }
    await page.goto('/')
    await page.getByText('더 자세히 적기').click()
    await noOverflow('1단계')
    await task(page).fill('회의 안내 문자를 보내고 싶어요. '.repeat(10))
    await make(page).click()
    await noOverflow('2단계')
    await toPaste(page).click()
    await noOverflow('3단계')
    await page.goto('/practice')
    await noOverflow('연습 고르기')
    await page.goto('/practice/ai?ex=card')
    await noOverflow('연습용 AI')
  })
})
