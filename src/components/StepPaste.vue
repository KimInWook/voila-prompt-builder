<script setup lang="ts">
import { ref } from 'vue'
import { copyText } from '../lib/clipboard'
import { useGuide } from '../lib/guide'
import { announce } from '../lib/announce'
import HelperSpot from './HelperSpot.vue'

const props = defineProps<{
  prompt: string
  fileNames: string[]
  realFileNames: string[]
  /** 연습 한 판 중이면 고른 예시. 세 AI 대신 연습용 AI 하나만 보인다(plan 2장) */
  practiceExample?: string
}>()
const emit = defineEmits<{ back: []; restart: []; finish: [] }>()
const { guide, ring } = useGuide()

// 주소에 글을 담지 않는다(handoff 2.5). 새 창만 열고, 글은 클립보드로 넘긴다.
const realServices = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Claude', url: 'https://claude.ai/new' },
  { name: 'Gemini', url: 'https://gemini.google.com/app' },
]
// 연습용 AI 창에는 어떤 예시인지만 주소로 넘긴다. 글은 주소에 담지 않는다(handoff 2.5)
const services = props.practiceExample
  ? [{ name: '연습용 AI', url: `/practice/ai?ex=${encodeURIComponent(props.practiceExample)}` }]
  : realServices

const opened = ref('')
const copyFailed = ref(false)

function openWith(name: string) {
  // 링크가 새 창을 여는 동안 복사한다. 누른 순간 안에서 시작해야 브라우저가 막지 않는다.
  opened.value = name
  copyFailed.value = false
  if (guide?.is('open')) guide.next()
  copyText(props.prompt).then(report)
}

async function copyOnly() {
  opened.value = '다른 AI'
  report(await copyText(props.prompt))
}

const COPY_FAILED = '복사가 안 됐어요. 앞 단계로 돌아가 글을 길게 눌러 직접 복사해 주세요.'
const copiedText = () => `복사했어요. ${opened.value === '다른 AI' ? '쓰시는 AI' : opened.value} 창에서 아래 순서대로 해 주세요.`

// 화면 낭독기에는 공용 알림 칸으로 알린다(src/lib/announce.ts)
function report(ok: boolean) {
  copyFailed.value = !ok
  announce(ok ? copiedText() : COPY_FAILED, !ok)
}
</script>

<template>
  <section>
    <h1>쓰시는 AI를 눌러 주세요</h1>
    <p class="lead">누르면 글이 복사되고, 그 AI가 새 창으로 열려요.</p>

    <HelperSpot name="open" />
    <ul class="services" :class="{ 'tut-ring': ring('open') }">
      <li v-for="s in services" :key="s.name">
        <a
          class="service"
          :href="s.url"
          target="_blank"
          rel="noopener noreferrer"
          @click="openWith(s.name)"
        >{{ s.name }} 열기<span class="sr-only"> (새 창)</span></a>
      </li>
    </ul>
    <button v-if="!practiceExample" type="button" class="secondary other" @click="copyOnly">
      다른 AI를 써요 (복사만 하기)
    </button>

    <p v-if="copyFailed" class="status error">{{ COPY_FAILED }}</p>
    <p v-else-if="opened" class="status">{{ copiedText() }}</p>

    <ol class="guide" :class="{ active: opened && !copyFailed }">
      <li>AI 화면 아래쪽의 <strong>글 쓰는 칸</strong>을 한 번 누르세요.</li>
      <li>
        <strong>붙여 넣기</strong>를 하세요.
        <span class="how">컴퓨터: Ctrl 키를 누른 채 V (맥은 ⌘ 누른 채 V) · 휴대폰: 칸을 길게 누르고 '붙여넣기'</span>
        <!-- 화면 낭독기 사용자용 안내. 보는 분 화면은 늘리지 않는다(.claude/plans/accessibility.md 1장 7) -->
        <span class="sr-only">화면 낭독기를 쓰시면, AI 창에서 글 쓰는 칸으로 이동해 편집 상태에서 붙여 넣기를 하세요.</span>
      </li>
      <li v-if="realFileNames.length">
        <strong>파일을 올리세요</strong>: {{ realFileNames.join(', ') }}
        <span class="how">글 쓰는 칸 옆의 클립(📎)이나 + 단추를 누르면 올릴 수 있어요.</span>
        <span v-if="fileNames.some((n, i) => n !== realFileNames[i])" class="how">
          파일 이름에 개인정보가 있어요. 이름을 바꾼 뒤에 올려 주세요.
        </span>
      </li>
      <li><strong>보내기</strong>를 누르세요. AI가 먼저 물어보면 번호로 답하면 돼요.</li>
    </ol>

    <template v-if="practiceExample">
      <HelperSpot name="back" />
      <button type="button" class="primary finish" :class="{ 'tut-ring': ring('back') }" @click="emit('finish')">
        연습용 AI에서 다 했어요
      </button>
    </template>
    <p v-else class="small note">처음 쓰는 AI라면 그 회사의 가입이나 로그인이 먼저 나올 수 있어요.</p>

    <div class="row">
      <button type="button" class="secondary" @click="emit('back')">글 다시 보기</button>
      <button type="button" class="secondary" @click="emit('restart')">처음부터 다시</button>
    </div>
  </section>
</template>

<style scoped>
.services {
  list-style: none;
  margin: 28px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.service {
  display: block;
  padding: 20px 24px;
  border: 2px solid var(--ink);
  border-radius: 14px;
  background: var(--accent);
  color: var(--ink);
  font-size: 22px;
  font-weight: 700;
  text-decoration: none;
}
.service:hover {
  background: var(--accent-hover);
}
.other {
  margin-top: 12px;
  width: 100%;
}
.status {
  margin: 20px 0 0;
  font-weight: 700;
}
.status.error {
  color: var(--error);
}
.guide {
  margin: 24px 0 0;
  padding: 24px 24px 24px 52px;
  border: 2px solid var(--line);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.guide.active {
  border-color: var(--ink);
}
.how {
  display: block;
  margin-top: 4px;
  color: var(--gray);
  font-size: 17px;
}
.finish {
  margin-top: 24px;
}
.note {
  margin-top: 16px;
}
.row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 32px;
}
.row .secondary {
  flex: 1 1 200px;
}
</style>
