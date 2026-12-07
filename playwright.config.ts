import { defineConfig } from '@playwright/test'

// 설치된 Chrome으로 돌린다(브라우저를 따로 내려받지 않는다).
// 기본은 빌드한 결과물을 미리보기 서버로 띄워 시험한다.
// 배포본을 시험하려면: BASE_URL=https://prompt.narapass.me npm run test:e2e
const deployed = process.env.BASE_URL

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: deployed ?? 'http://localhost:4317',
    channel: 'chrome',
    viewport: { width: 1280, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  },
  webServer: deployed
    ? undefined
    : {
        command: 'npm run build && npx vite preview --port 4317 --strictPort',
        url: 'http://localhost:4317',
        reuseExistingServer: false,
        timeout: 120_000,
      },
})
