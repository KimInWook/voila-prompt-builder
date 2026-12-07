import { test, expect, type Page, type BrowserContext } from '@playwright/test'

// 튜토리얼 '연습 한 판'(.claude/plans/tutorial-practice.md)을 처음 쓰는 사람의 눈으로 따라간다.
// 도우미 글이 흘러나오는 것을 기다리지 않도록, 흐름 시험은 '움직임 줄이기'로 돌린다(그때는 글이 한번에 나온다).

const consoleErrors = new WeakMap<Page, string[]>()
function watchErrors(page: Page) {
  const errors: string[] = []
  consoleErrors.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
}

test.beforeEach(async ({ page }) => watchErrors(page))
test.afterEach(async ({ page }) => {
  expect(consoleErrors.get(page), '콘솔 오류').toEqual([])
})

const bubble = (page: Page) => page.getByTestId('helper-bubble')
const ringed = (page: Page) => page.locator('.tut-ring')
const ok = (page: Page) => page.getByRole('button', { name: '알겠어요' })

async function openPracticeAI(page: Page, context: BrowserContext) {
  const [ai] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: '연습용 AI 열기' }).click()])
  await ai.waitForLoadState()
  watchErrors(ai)
  return ai
}

async function toPasteStep(page: Page, example: RegExp = /손주 생일 카드/) {
  await page.goto('/')
  await page.getByRole('button', { name: '처음이세요? 먼저 연습해 보기' }).click()
  await page.getByRole('button', { name: example }).click()
  await ok(page).click()
  await ok(page).click()
  await page.getByRole('button', { name: 'AI에게 보낼 글 만들기' }).click()
  await ok(page).click()
  await page.getByRole('button', { name: '이 글을 AI에 붙여 넣으러 가기' }).click()
}

test.describe('움직임 줄이기', () => {
  test.use({ reducedMotion: 'reduce' })

  test('첫 화면 단추로 연습을 시작하면 주소 · 연습 띠 · 도우미가 나온다', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '처음이세요? 먼저 연습해 보기' }).click()
    await expect(page).toHaveURL(/\/practice$/)
    await expect(page.getByText('연습 중이에요.')).toBeVisible()
    await expect(page.locator('h1')).toHaveText('연습할 일을 골라 주세요')
    await expect(bubble(page)).toContainText('해 보고 싶은 일을 하나 눌러 주세요')
    await expect(ringed(page)).toHaveClass(/examples/)
    // 연습 중에는 연습 단추를 다시 보이지 않는다
    await page.getByRole('button', { name: /손주 생일 카드/ }).click()
    await expect(page.getByRole('button', { name: '처음이세요? 먼저 연습해 보기' })).toHaveCount(0)
  })

  test('연습 한 판을 끝까지: 세 단계 → 새 탭의 연습용 AI에 붙여 넣고 번호로 답하기 → 탭 닫기 → 진짜로', async ({
    page,
    context,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '처음이세요? 먼저 연습해 보기' }).click()
    await page.getByRole('button', { name: /손주 생일 카드/ }).click()

    // 1단계: 입력창 → '더 자세히' → 만들기 단추 순서로 비춘다
    await expect(page.locator('#task')).toHaveValue('손주 생일 카드에 쓸 짧은 글이 필요해요')
    await expect(page.locator('#task')).toHaveClass(/tut-ring/)
    await ok(page).click()
    await expect(page.locator('summary')).toHaveClass(/tut-ring/)
    await ok(page).click()
    await expect(page.getByRole('button', { name: 'AI에게 보낼 글 만들기' })).toHaveClass(/tut-ring/)
    // 하이라이트 밖은 흐리지만 누를 수는 있다
    expect(Number(await page.locator('.examples').evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(1)
    await page.getByRole('button', { name: 'AI에게 보낼 글 만들기' }).click()

    // 2단계
    await expect(page.locator('pre.prompt')).toHaveClass(/tut-ring/)
    await expect(bubble(page)).toContainText('잘하셨어요!')
    await ok(page).click()
    await page.getByRole('button', { name: '이 글을 AI에 붙여 넣으러 가기' }).click()

    // 3단계: 세 AI 대신 연습용 AI 하나. 주소에는 예시 이름만 있고 글은 없다
    await expect(page.getByRole('link', { name: 'ChatGPT 열기' })).toHaveCount(0)
    const link = page.getByRole('link', { name: '연습용 AI 열기' })
    await expect(link).toHaveAttribute('href', '/practice/ai?ex=card')
    await expect(link).toHaveAttribute('target', '_blank')
    const ai = await openPracticeAI(page, context)
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied).toContain('[먼저 이렇게 물어봐 주세요]')
    await expect(page.getByRole('button', { name: '연습용 AI에서 다 했어요' })).toHaveClass(/tut-ring/)

    // 연습용 AI 창
    await expect(ai.getByText('연습용이에요. 진짜 AI가 아니에요.')).toBeVisible()
    await expect(bubble(ai)).toContainText('「글 쓰는 칸」을 한 번 눌러 주세요')
    await ai.locator('#composer').click()
    await expect(bubble(ai)).toContainText('붙여 넣기를 해요')
    await ai.keyboard.press('ControlOrMeta+V')
    await expect(ai.locator('#composer')).toHaveValue(copied)
    await expect(ai.getByRole('button', { name: '보내기' })).toHaveClass(/tut-ring/)
    await ai.getByRole('button', { name: '보내기' }).click()

    await expect(ai.locator('.msg.ai').last()).toContainText('첫 번째 질문이에요.')
    await expect(ai.locator('.msg.ai').last()).toContainText('4. 잘 모르겠어요. 알아서 정해 주세요')
    await expect(bubble(ai)).toContainText('1을 쓰고 보내기')
    await ai.locator('#composer').fill('1')
    await ai.keyboard.press('Enter')
    await expect(ai.locator('.msg.ai').last()).toContainText('두 번째 질문이에요.')
    await ai.locator('#composer').fill('4번')
    await ai.keyboard.press('Enter')

    const result = ai.locator('.msg.ai').last()
    await expect(result).toContainText('이렇게 정했어요')
    await expect(result).toContainText('받는 손주: 유치원 다니는 손주')
    await expect(result).toContainText('(알아서 정했어요)')
    await expect(result).toContainText('(손주 이름)')
    await expect(result).toContainText('고치고 싶은 곳이 있으면 말씀해 주세요.')
    await expect(result).toHaveClass(/tut-ring/)
    await ok(ai).click()

    // 탭을 닫으면 원래 탭이 저절로 마침 화면으로
    await ai.getByRole('button', { name: '이 탭 닫고 돌아가기' }).click()
    await expect(page.locator('h1')).toHaveText('연습을 마쳤어요')
    expect(ai.isClosed()).toBe(true)

    // 진짜로 해 보기 → 빈 본 화면
    await page.getByRole('button', { name: '진짜로 해 보기' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('#task')).toHaveValue('')
    await expect(page.getByText('연습 중이에요.')).toHaveCount(0)
    await expect(bubble(page)).toHaveCount(0)
    await expect(ringed(page)).toHaveCount(0)
  })

  test("연습용 AI 탭이 알려 오지 않아도 '다 했어요' 단추로 마칠 수 있다", async ({ page }) => {
    await toPasteStep(page, /회의 내용/)
    await expect(page.getByRole('link', { name: '연습용 AI 열기' })).toHaveAttribute('href', '/practice/ai?ex=meeting')
    await page.getByRole('button', { name: '연습용 AI에서 다 했어요' }).click()
    await expect(page.locator('h1')).toHaveText('연습을 마쳤어요')
  })

  test('연습 주소로 바로 들어오고, 연습 그만하기로 본 화면에 돌아간다', async ({ page }) => {
    await page.goto('/practice')
    await expect(page.locator('h1')).toHaveText('연습할 일을 골라 주세요')
    await page.getByRole('button', { name: '연습 그만하기' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('h1')).toContainText('맡기고 싶으세요')
    await expect(page.getByRole('button', { name: '처음이세요? 먼저 연습해 보기' })).toBeVisible()
  })

  test("연습용 AI: 다른 글을 두 번 붙여 넣으면 알려 주고 '대신 넣어 주기'가 나온다", async ({ page }) => {
    await page.goto('/practice/ai?ex=meeting')
    await page.evaluate(() => navigator.clipboard.writeText('엉뚱한 글'))
    await page.locator('#composer').click()
    await page.keyboard.press('ControlOrMeta+V')
    await expect(page.locator('#composer')).toHaveValue('')
    await expect(bubble(page)).toContainText('이 글은 연습 글이 아니에요')
    await expect(page.getByRole('button', { name: '대신 넣어 주기' })).toHaveCount(0)

    await page.evaluate(() => navigator.clipboard.writeText(''))
    await page.keyboard.press('ControlOrMeta+V')
    await expect(bubble(page)).toContainText('붙여 넣을 글이 없어요')
    await page.getByRole('button', { name: '대신 넣어 주기' }).click()
    await expect(page.locator('#composer')).toHaveValue(/어제 회의 내용을 정리해서/)
    await expect(page.getByRole('button', { name: '보내기' })).toHaveClass(/tut-ring/)
  })

  test('연습용 AI: 번호 대신 직접 적은 답도 받아 준다', async ({ page }) => {
    await page.goto('/practice/ai?ex=meeting')
    await page.locator('#composer').click()
    await page.evaluate(() => navigator.clipboard.writeText('[먼저 이렇게 물어봐 주세요]'))
    await page.keyboard.press('ControlOrMeta+V')
    await page.keyboard.press('Enter')
    await page.locator('#composer').fill('영업팀 사람들')
    await page.keyboard.press('Enter')
    await page.locator('#composer').fill('3')
    await page.keyboard.press('Enter')
    const result = page.locator('.msg.ai').last()
    await expect(result).toContainText('받는 사람: 영업팀 사람들')
    await expect(result).toContainText('메일 모양: 할 일과 마감 중심으로')
    await expect(result).toContainText('(회의 날짜)')
  })

  for (const width of [320, 390]) {
    test(`${width}px 화면: 연습 화면들이 가로로 넘치지 않고, 누르는 곳은 44px 이상이다`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      const check = async (where: string) => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), `${where} 넘침`).toBe(false)
        const small = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('button, a')]
            .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44)
            .map((e) => e.textContent?.trim()),
        )
        expect(small, `${where} 작은 단추`).toEqual([])
      }
      await page.goto('/practice')
      await check('예시 고르기')
      await page.getByRole('button', { name: /손주 생일 카드/ }).click()
      await check('1단계')
      await page.goto('/practice/ai?ex=card')
      await check('연습용 AI')
    })
  }
})

test.describe('도우미 말하기', () => {
  test('글이 한 글자씩 흘러나오고, 말풍선을 누르면 한번에 다 나온다. 화면 낭독기에는 처음부터 다 된 문장', async ({
    page,
  }) => {
    await page.goto('/practice')
    const full = '안녕하세요! 처음부터 끝까지 한 번 같이 해 봐요. 먼저 해 보고 싶은 일을 하나 눌러 주세요.'
    const visibleText = page.locator('.bubble .text')
    await expect(page.locator('.bubble .sr-only')).toHaveText(full)
    await expect(page.getByTestId('announce-polite')).toHaveText(full)
    await expect(page.locator('.character.talking')).toHaveCount(1)
    expect((await visibleText.innerText()).length).toBeLessThan(full.length)
    await bubble(page).click()
    await expect(visibleText).toHaveText(full)
    await expect(page.locator('.character.talking')).toHaveCount(0)
  })

  test("'알겠어요'는 글이 다 나온 뒤에 보이고, 소리는 처음에 꺼져 있다", async ({ page }) => {
    await page.goto('/practice')
    await page.getByRole('button', { name: /손주 생일 카드/ }).click()
    await expect(ok(page)).toHaveCount(0)
    await bubble(page).click()
    await expect(ok(page)).toBeVisible()
    // 한국어 목소리가 없는 기기에서는 단추가 숨는다
    const sound = page.getByRole('button', { name: '소리로 듣기' })
    if (await sound.count()) await expect(sound).toHaveAttribute('aria-pressed', 'false')
  })
})
