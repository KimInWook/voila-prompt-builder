import { defineConfig } from '@playwright/test'

// 설치된 Chrome으로 돌린다(브라우저를 따로 내려받지 않는다).
// 빌드한 결과물을 미리보기 서버로 띄워 시험한다.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4317',
    channel: 'chrome',
    viewport: { width: 1280, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4317 --strictPort',
    url: 'http://localhost:4317',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
