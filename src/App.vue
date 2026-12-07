<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref } from 'vue'
import StepBar from './components/StepBar.vue'
import StepWrite from './components/StepWrite.vue'
import StepReview from './components/StepReview.vue'
import StepPaste from './components/StepPaste.vue'
import PracticePick from './components/PracticePick.vue'
import PracticeDone from './components/PracticeDone.vue'
import { buildPrompt, emptyInput } from './lib/buildPrompt'
import { createGuide, GUIDE } from './lib/guide'
import { findExample, GUIDE_STEPS, PRACTICE_CHANNEL } from './lib/practice'

// 입력은 이 화면의 메모리에만 둔다. 저장하지도, 어디로 보내지도 않는다.
const input = ref(emptyInput())
const prompt = computed(() => buildPrompt(input.value))
const heading = ref<HTMLElement | null>(null)

// 연습 한 판(.claude/plans/tutorial-practice.md): /practice 주소로 바로 들어올 수도 있다(링크로 보내 주기)
const isPracticePath = () => location.pathname.replace(/\/+$/, '') === '/practice'
const practice = ref(isPracticePath())
const exampleId = ref('')
// 연습: 0 예시 고르기 → 1~3 본 화면과 같은 세 단계 → 4 마침
const step = ref(practice.value ? 0 : 1)

const SCREENS = ['pick', 'write', 'review', 'paste', 'done'] as const
const guide = createGuide(() => (practice.value ? GUIDE_STEPS[SCREENS[step.value]!] : []))
provide(GUIDE, guide)

async function go(next: number) {
  step.value = next
  await nextTick()
  window.scrollTo({ top: 0 })
  // 화면이 바뀐 것을 화면 낭독기에도 알린다
  heading.value?.querySelector('h1')?.setAttribute('tabindex', '-1')
  heading.value?.querySelector<HTMLElement>('h1')?.focus()
}

function restart() {
  input.value = emptyInput()
  go(practice.value ? 0 : 1)
}

function startPractice() {
  history.pushState(null, '', '/practice')
  practice.value = true
  input.value = emptyInput()
  go(0)
}

function pickExample(id: string) {
  exampleId.value = id
  input.value = { ...emptyInput(), task: findExample(id).task }
  go(1)
}

// 연습을 마치거나 그만두면 빈 본 화면으로(plan 1장 8). 연습 글은 버린다
function leavePractice() {
  history.pushState(null, '', '/')
  practice.value = false
  input.value = emptyInput()
  go(1)
}

function onPopState() {
  practice.value = isPracticePath()
  input.value = emptyInput()
  go(practice.value ? 0 : 1)
}

// 연습용 AI 탭에서 '다 했어요'를 알려 오면 저절로 마침 화면으로(새 탭은 noopener라 이 창을 직접 바꿀 수 없다)
let channel: BroadcastChannel | null = null
onMounted(() => {
  window.addEventListener('popstate', onPopState)
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel(PRACTICE_CHANNEL)
    channel.onmessage = (e) => {
      if (e.data === 'done' && practice.value && step.value === 3) go(4)
    }
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('popstate', onPopState)
  channel?.close()
})
</script>

<template>
  <div class="page">
    <div v-if="practice" class="practice-bar">
      <p><strong>연습 중이에요.</strong> 진짜 AI로는 가지 않아요.</p>
      <button type="button" class="secondary" @click="leavePractice">연습 그만하기</button>
    </div>
    <header class="top">
      <div class="brand">
        <p class="name"><span class="voila">Voilà!</span><span class="product">Prompt Builder</span></p>
        <p class="tagline">AI에게 보낼 글을 만들어 드려요</p>
      </div>
      <StepBar v-if="step >= 1 && step <= 3" :current="step" />
    </header>

    <main ref="heading" :class="{ 'tut-active': practice }">
      <PracticePick v-if="step === 0" @pick="pickExample" />
      <StepWrite v-else-if="step === 1" v-model="input" @next="go(2)" @practice="startPractice" />
      <StepReview v-else-if="step === 2" :prompt="prompt" @next="go(3)" @back="go(1)" />
      <StepPaste
        v-else-if="step === 3"
        :prompt="prompt"
        :file-names="input.fileNames"
        :real-file-names="input.realFileNames"
        :practice-example="practice ? exampleId || findExample(null).id : undefined"
        @back="go(2)"
        @restart="restart"
        @finish="go(4)"
      />
      <PracticeDone v-else @real="leavePractice" />
    </main>
  </div>
</template>

<style scoped>
.page {
  max-width: 680px;
  margin: 0 auto;
  padding: 28px 24px 80px;
}
.practice-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin: -12px 0 24px;
  padding: 12px 16px;
  border: 2px solid var(--ink);
  border-radius: 14px;
  background: var(--accent-soft);
}
.practice-bar p {
  margin: 0;
}
.top {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 48px;
}
.brand p {
  margin: 0;
}
.name {
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.name span {
  display: block;
}
/* 친근한 느낌 — '짠!' 하고 말을 거는 말풍선. 작게, 비스듬히, 꼬리는 아래 제품 이름을 가리킨다 */
.voila {
  position: relative;
  width: fit-content;
  padding: 3px 12px 4px;
  border: 2px solid var(--ink);
  border-radius: 999px;
  background: var(--accent);
  font-size: 16px;
  transform: rotate(-8deg);
  transform-origin: left bottom;
  margin: 0 0 4px 2px;
}
.voila::after {
  content: '';
  position: absolute;
  left: 16px;
  bottom: -7px;
  width: 10px;
  height: 10px;
  background: var(--accent);
  border-right: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
  transform: rotate(45deg);
}
.product {
  font-size: 26px;
}
.brand .tagline {
  margin-top: 6px;
  font-size: 17px;
  color: var(--gray);
}
</style>
