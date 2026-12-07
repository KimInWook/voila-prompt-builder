// 카카오톡 등 링크 미리보기 그림(1200×630 PNG)을 만든다.
// 사이트와 같은 글꼴 · 색 · 도우미 캐릭터로 그린다. 문구를 바꾸면 다시 돌린다: node scripts/make-og.mjs
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

const root = fileURLToPath(new URL('..', import.meta.url))
const font = pathToFileURL(join(root, 'node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2')).href

// src/components/HelperCharacter.vue 와 같은 모양
const character = (cheer) => `
<svg viewBox="0 0 100 84" class="character">
  <g transform="rotate(-8 50 42)">
    <path d="M34 6 H66 A28 28 0 0 1 66 62 H40 L26 78 L30 61.7 A28 28 0 1 1 34 6 Z" fill="#ffd12e" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="26" cy="40" r="5" fill="#ffad8f" opacity="0.7"/>
    <circle cx="74" cy="40" r="5" fill="#ffad8f" opacity="0.7"/>
    ${
      cheer
        ? `<path d="M32 31 Q38 23 44 31" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>
           <path d="M56 31 Q62 23 68 31" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>
           <path d="M40 40 Q50 54 60 40 Z" fill="#000" stroke="#000" stroke-width="2" stroke-linejoin="round"/>`
        : `<circle cx="38" cy="29" r="4.5" fill="#000"/><circle cx="62" cy="29" r="4.5" fill="#000"/>
           <path d="M42 41 Q50 49 58 41" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>`
    }
  </g>
</svg>`

const page = ({ eyebrow, title, sub, cheer }) => `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><style>
@font-face { font-family: P; src: url('${font}') format('woff2'); font-weight: 45 920; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; background: #fff; font-family: P, sans-serif; color: #000; word-break: keep-all; }
.wrap { height: 100%; display: flex; align-items: center; gap: 56px; padding: 0 88px; }
.character { width: 300px; flex: none; }
.eyebrow { display: inline-block; padding: 8px 20px; border: 3px solid #000; border-radius: 999px; background: #fff1b8; font-size: 30px; font-weight: 700; }
h1 { margin-top: 24px; font-size: 76px; line-height: 1.22; font-weight: 800; letter-spacing: -0.03em; }
p { margin-top: 24px; font-size: 32px; color: #595959; }
.url { position: absolute; right: 88px; bottom: 44px; font-size: 26px; font-weight: 600; color: #595959; }
.bar { position: absolute; left: 0; right: 0; bottom: 0; height: 16px; background: #ffd12e; }
</style></head><body>
<div class="wrap">${character(cheer)}<div>
  <span class="eyebrow">${eyebrow}</span>
  <h1>${title}</h1>
  <p>${sub}</p>
</div></div>
<span class="url">prompt.narapass.me</span><div class="bar"></div>
</body></html>`

const cards = [
  {
    file: 'og.png',
    eyebrow: 'Voilà Prompt Builder',
    title: 'AI에게 보낼 글을<br>만들어 드려요',
    sub: '하고 싶은 일을 편하게 적기만 하세요',
    cheer: false,
  },
  {
    file: 'og-practice.png',
    eyebrow: '연습해 보기',
    title: 'AI, 처음이세요?<br>한 번 같이 해 봐요',
    sub: '도우미가 한 단계씩 알려 드려요',
    cheer: true,
  },
]

const dir = mkdtempSync(join(tmpdir(), 'voila-og-'))
const browser = await chromium.launch({ channel: 'chrome' })
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const card of cards) {
  const html = join(dir, card.file + '.html')
  writeFileSync(html, page(card))
  await tab.goto(pathToFileURL(html).href)
  await tab.evaluate(() => document.fonts.ready)
  await tab.screenshot({ path: join(root, 'public', card.file) })
  console.log('public/' + card.file)
}
await browser.close()
