import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// 배포(Vercel)와 같은 보안 헤더를 미리보기 서버에도 건다. 시험이 실제 배포와 같은 조건에서 돌게 하려는 것이다.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf-8')) as {
  headers: { headers: { key: string; value: string }[] }[]
}
const deployHeaders = Object.fromEntries(vercel.headers[0]!.headers.map((h) => [h.key, h.value]))

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  preview: { headers: deployHeaders },
  // /practice 주소는 링크 미리보기가 다른 practice.html을 보여 준다(화면은 같은 앱)
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        practice: fileURLToPath(new URL('./practice.html', import.meta.url)),
      },
    },
  },
})
