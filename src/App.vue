<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import StepBar from './components/StepBar.vue'
import StepWrite from './components/StepWrite.vue'
import StepReview from './components/StepReview.vue'
import StepPaste from './components/StepPaste.vue'
import { buildPrompt, emptyInput } from './lib/buildPrompt'

// 입력은 이 화면의 메모리에만 둔다. 저장하지도, 어디로 보내지도 않는다.
const input = ref(emptyInput())
const step = ref(1)
const prompt = computed(() => buildPrompt(input.value))

const heading = ref<HTMLElement | null>(null)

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
  go(1)
}
</script>

<template>
  <div class="page">
    <header class="top">
      <div class="brand">
        <p class="name"><span class="voila">Voilà!</span><span class="product">Prompt Builder</span></p>
        <p class="tagline">AI에게 보낼 글을 만들어 드려요</p>
      </div>
      <StepBar :current="step" />
    </header>

    <main ref="heading">
      <StepWrite v-if="step === 1" v-model="input" @next="go(2)" />
      <StepReview v-else-if="step === 2" :prompt="prompt" @next="go(3)" @back="go(1)" />
      <StepPaste
        v-else
        :prompt="prompt"
        :file-names="input.fileNames"
        :real-file-names="input.realFileNames"
        @back="go(2)"
        @restart="restart"
      />
    </main>
  </div>
</template>

<style scoped>
.page {
  max-width: 680px;
  margin: 0 auto;
  padding: 28px 24px 80px;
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
