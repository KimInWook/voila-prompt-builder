<script setup lang="ts">
// 도우미 캐릭터 + 말풍선(plan 1장 11~14 · 3.1).
// 설명은 말하는 빠르기로 한 글자씩 흘러나오고, 그동안 입이 움직인다. 말풍선을 누르면 나머지가 한번에 나온다.
// 움직임 줄이기 설정이면 처음부터 한번에. 화면 낭독기에는 다 된 문장을 한 번에 알린다.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import HelperCharacter from './HelperCharacter.vue'
import { canSpeak, soundOn, speak, speaking, stopSpeaking } from '../lib/speech'
import { announce } from '../lib/announce'

const props = defineProps<{ text: string; confirm?: string; cheer?: boolean }>()
const emit = defineEmits<{ confirm: [] }>()

/** 초당 글자 수 — 말하는 빠르기(plan 1장 12) */
const CHARS_PER_SECOND = 8

const chars = computed(() => Array.from(props.text))
const shown = ref(0)
const done = computed(() => shown.value >= chars.value.length)
const talking = computed(() => !done.value || (soundOn.value && speaking.value))
let timer: number | undefined

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function stop() {
  if (timer !== undefined) window.clearInterval(timer)
  timer = undefined
}

function showAll() {
  stop()
  shown.value = chars.value.length
}

function start() {
  stop()
  // 화면 낭독기에는 다 된 문장을 한 번에(공용 알림 칸으로. 말풍선 안에 알림 칸을 두면 새로 생길 때 읽히지 않을 수 있다)
  announce(props.text)
  if (soundOn.value) speak(props.text)
  if (reducedMotion()) return showAll()
  shown.value = 0
  timer = window.setInterval(() => {
    shown.value++
    if (done.value) stop()
  }, 1000 / CHARS_PER_SECOND)
}

watch(() => props.text, start, { immediate: true })
onBeforeUnmount(() => {
  stop()
  stopSpeaking()
})

function toggleSound() {
  soundOn.value = !soundOn.value
  if (soundOn.value) speak(props.text)
  else stopSpeaking()
}
</script>

<template>
  <div class="helper">
    <HelperCharacter :talking="talking" :cheer="cheer" />
    <div class="bubble" :class="{ streaming: !done }" data-testid="helper-bubble" @click="showAll">
      <!-- 읽기 모드로 다시 읽을 때를 위한 다 된 문장. 흘러나오는 글자는 낭독기에서 숨긴다 -->
      <p class="sr-only">{{ text }}</p>
      <p class="text" aria-hidden="true">{{ chars.slice(0, shown).join('') }}</p>
      <div v-if="done" class="helper-actions">
        <button v-if="confirm" type="button" class="primary small-primary" @click.stop="emit('confirm')">
          {{ confirm }}
        </button>
        <slot />
        <button
          v-if="canSpeak"
          type="button"
          class="secondary sound"
          :aria-pressed="soundOn"
          @click.stop="toggleSound"
        >
          {{ soundOn ? '소리 끄기' : '소리로 듣기' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.helper {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 28px 0 14px;
}
.bubble {
  position: relative;
  flex: 1;
  min-width: 0;
  padding: 16px 20px;
  border: 2px solid var(--ink);
  border-radius: 16px;
  background: var(--paper);
  cursor: pointer;
}
/* 꼬리 — 캐릭터 쪽을 가리킨다 */
.bubble::before {
  content: '';
  position: absolute;
  left: -9px;
  top: 22px;
  width: 14px;
  height: 14px;
  background: var(--paper);
  border-left: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
  transform: rotate(45deg);
}
.text {
  margin: 0;
  min-height: 1.6em;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.streaming .text::after {
  content: '▍';
  margin-left: 2px;
  color: var(--gray);
}
.helper-actions {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.small-primary {
  width: auto;
  min-height: 56px;
  padding: 10px 24px;
  font-size: 20px;
}
.sound {
  margin-left: auto;
}
</style>
