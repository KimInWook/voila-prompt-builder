<script setup lang="ts">
// 연습용 AI 창(plan 3장). 새 탭으로 열린다. AI를 부르지 않고, 미리 적어 둔 질문 두 개와 결과만 보여 준다.
// 특정 회사 화면을 흉내 내지 않는 평범한 대화창이다.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import HelperGuide from './HelperGuide.vue'
import Announcer from './Announcer.vue'
import { createGuide } from '../lib/guide'
import {
  findExample,
  GUIDE_STEPS,
  isBuilderPrompt,
  practicePrompt,
  PRACTICE_CHANNEL,
  questionText,
  readAnswer,
  resultText,
} from '../lib/practice'

const ex = findExample(new URLSearchParams(location.search).get('ex'))
const guide = createGuide(() => GUIDE_STEPS.ai)
// 안내 순서: 0 칸 누르기 → 1 붙여 넣기 → 2 보내기 → 3 첫 답 → 4 둘째 답 → 5 결과 보기 → 6 탭 닫기
const at = (i: number) => guide.index.value === i

interface Message {
  from: 'me' | 'ai'
  text: string
  /** 화면에 지금까지 나온 글자 수(AI 글만 흘러나온다) */
  shown: number
}
const messages = ref<Message[]>([])
const draft = ref('')
const composer = ref<HTMLTextAreaElement | null>(null)
const answers: { index: number; decided: string }[] = []

// 도우미가 다르게 말해야 할 때(붙여 넣기 실패 · 탭이 안 닫힘)
const note = ref('')
const fails = ref(0)
const slow = ref(false)
// 두 번 실패하거나 30초가 지나면 '대신 넣어 주기'(plan 4장 3)
const showRescue = computed(() => at(1) && (fails.value >= 2 || slow.value))
let slowTimer: number | undefined

const aiBusy = ref(false)
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function scrollToEnd() {
  nextTick(() => composer.value?.scrollIntoView({ block: 'nearest' }))
}

/** AI 글은 진짜 AI처럼 빠르게 흘러나온다. 다 나오면 다음 안내로 */
function aiSays(text: string, then: () => void) {
  const msg: Message = { from: 'ai', text, shown: 0 }
  messages.value.push(msg)
  const m = messages.value[messages.value.length - 1]!
  aiBusy.value = true
  const finish = () => {
    m.shown = Array.from(text).length
    aiBusy.value = false
    lastAiDone.value = text
    then()
    scrollToEnd()
  }
  if (reducedMotion()) return finish()
  const timer = window.setInterval(() => {
    m.shown += 3
    if (m.shown >= Array.from(text).length) {
      window.clearInterval(timer)
      finish()
    }
  }, 40)
  scrollToEnd()
}

const lastAiDone = ref('')
const visible = (m: Message) => (m.from === 'ai' ? Array.from(m.text).slice(0, m.shown).join('') : m.text)

function onFocus() {
  if (at(0)) guide.next()
}

watch(
  () => guide.index.value,
  (i) => {
    if (i === 1 && slowTimer === undefined) slowTimer = window.setTimeout(() => (slow.value = true), 30_000)
  },
)

// 붙여 넣은 글이 연습 글이면 '보내기' 안내로. 아니면 원래 탭에서 다시 복사해 오도록 알린다
function onPaste(e: ClipboardEvent) {
  if (guide.index.value > 1) return
  const text = e.clipboardData?.getData('text') ?? ''
  if (isBuilderPrompt(text)) return // 그대로 들어가게 두고, 아래 watch가 다음 안내로 넘긴다
  e.preventDefault()
  fails.value++
  if (at(0)) guide.next()
  note.value = text.trim()
    ? "이 글은 연습 글이 아니에요. 원래 탭으로 돌아가 '연습용 AI 열기'를 한 번 더 누른 뒤, 여기에 다시 붙여 넣어 주세요."
    : "붙여 넣을 글이 없어요. 원래 탭으로 돌아가 '연습용 AI 열기'를 한 번 더 누른 뒤, 여기에 다시 붙여 넣어 주세요."
}

watch(draft, (text) => {
  if (guide.index.value <= 1 && isBuilderPrompt(text)) {
    note.value = ''
    guide.index.value = 2
  }
})

function rescue() {
  draft.value = practicePrompt(ex)
  composer.value?.focus()
}

function send() {
  const text = draft.value.trim()
  if (!text || aiBusy.value) return
  const i = guide.index.value
  if (i <= 2) {
    if (!isBuilderPrompt(text)) {
      note.value = '연습 글을 붙여 넣은 뒤에 보내기를 눌러 주세요.'
      return
    }
    messages.value.push({ from: 'me', text, shown: 0 })
    draft.value = ''
    guide.index.value = 3
    return aiSays(questionText(ex.questions[0], 0), () => {})
  }
  if (i === 3 || i === 4) {
    const q = ex.questions[i - 3]!
    answers.push(readAnswer(q, text))
    messages.value.push({ from: 'me', text, shown: 0 })
    draft.value = ''
    if (i === 3) {
      guide.index.value = 4
      return aiSays(questionText(ex.questions[1], 1), () => {})
    }
    guide.index.value = 5
    return aiSays(resultText(ex, answers), () => {})
  }
}

function onKeydown(e: KeyboardEvent) {
  // 진짜 AI 창처럼 Enter로 보낸다. 줄을 바꾸려면 Shift+Enter
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    send()
  }
}

let channel: BroadcastChannel | null = null
const closeFailed = ref(false)
function closeTab() {
  channel?.postMessage('done')
  window.close()
  // 닫히지 않는 브라우저도 있다. 그때는 직접 닫는 법을 알린다
  window.setTimeout(() => {
    closeFailed.value = true
    note.value =
      '이 브라우저는 단추로 탭을 닫을 수 없어요. 화면 위쪽(휴대폰은 아래쪽)의 탭 목록에서 이 탭을 닫아 주세요. 원래 화면은 그대로 열려 있어요.'
  }, 500)
}

const helperText = computed(() => note.value || guide.current.value?.text || '')
const showHelper = computed(() => !aiBusy.value && Boolean(guide.current.value))
const ring = (spot: string) => showHelper.value && guide.is(spot)

onMounted(() => {
  document.title = '연습용 AI — Voilà Prompt Builder'
  if ('BroadcastChannel' in window) channel = new BroadcastChannel(PRACTICE_CHANNEL)
})
onBeforeUnmount(() => {
  channel?.close()
  if (slowTimer !== undefined) window.clearTimeout(slowTimer)
})
</script>

<template>
  <Announcer />
  <div class="page">
    <header class="top">
      <h1>연습용 AI</h1>
      <p class="badge">연습용이에요. 진짜 AI가 아니에요.</p>
    </header>

    <main class="tut-active">
      <section class="chat">
        <ol class="log tut-keep">
          <li v-for="(m, i) in messages" :key="i" class="msg" :class="[m.from, { 'tut-ring': ring('result') && i === messages.length - 1 }]">
            <span class="who">{{ m.from === 'me' ? '나' : '연습용 AI' }}</span>
            <p class="body" :class="{ long: m.from === 'me' && m.text.length > 200 }">{{ visible(m) }}</p>
          </li>
        </ol>
        <!-- 흘러나오는 동안 한 글자씩 읽히지 않게, 다 나온 AI 글만 알린다 -->
        <p class="sr-only" aria-live="polite">{{ lastAiDone }}</p>

        <HelperGuide
          v-if="at(5) && showHelper"
          :key="guide.index.value"
          :text="helperText"
          :confirm="guide.current.value?.confirm"
          cheer
          @confirm="guide.next()"
        />

        <template v-if="guide.index.value <= 4">
          <HelperGuide
            v-if="showHelper"
            :key="`${guide.index.value}-${note}`"
            :text="helperText"
            :cheer="!note && guide.current.value?.cheer"
          >
            <button v-if="showRescue" type="button" class="secondary" @click.stop="rescue">대신 넣어 주기</button>
          </HelperGuide>
          <div class="composer">
            <label class="sr-only" for="composer">글 쓰는 칸</label>
            <textarea
              id="composer"
              ref="composer"
              v-model="draft"
              rows="3"
              placeholder="여기에 글을 써요"
              :class="{ 'tut-ring': ring('composer') }"
              @focus="onFocus"
              @paste="onPaste"
              @keydown="onKeydown"
            ></textarea>
            <button type="button" class="primary send" :class="{ 'tut-ring': ring('send') }" :disabled="aiBusy" @click="send">
              보내기
            </button>
          </div>
        </template>

        <template v-if="at(6)">
          <HelperGuide :key="`close-${note}`" :text="helperText" cheer />
          <button v-if="!closeFailed" type="button" class="primary" :class="{ 'tut-ring': ring('close') }" @click="closeTab">
            이 탭 닫고 돌아가기
          </button>
        </template>
      </section>
    </main>
  </div>
</template>

<style scoped>
.page {
  max-width: 680px;
  margin: 0 auto;
  padding: 24px 24px 80px;
}
.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-bottom: 24px;
}
.top h1 {
  font-size: 30px;
}
.badge {
  margin: 0;
  padding: 6px 14px;
  border: 2px solid var(--ink);
  border-radius: 999px;
  background: var(--accent-soft);
  font-size: 17px;
  font-weight: 700;
}
.log {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.msg {
  max-width: 92%;
  padding: 14px 18px;
  border-radius: 16px;
}
.msg.me {
  align-self: flex-end;
  background: var(--paper-2);
}
.msg.ai {
  align-self: flex-start;
  border: 2px solid var(--line);
}
.who {
  display: block;
  font-size: 15px;
  color: var(--gray);
  font-weight: 700;
}
.body {
  margin: 4px 0 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.body.long {
  max-height: 9em;
  overflow: auto;
  font-size: 16px;
}
.composer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}
.send:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
