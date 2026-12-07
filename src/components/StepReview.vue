<script setup lang="ts">
import { ref } from 'vue'
import { copyText } from '../lib/clipboard'
import { useGuide } from '../lib/guide'
import { announce } from '../lib/announce'
import HelperSpot from './HelperSpot.vue'

const props = defineProps<{ prompt: string }>()
const emit = defineEmits<{ next: []; back: [] }>()
const { ring } = useGuide()

const copied = ref<'' | 'ok' | 'fail'>('')

const COPIED = '복사했어요. 쓰시는 AI 입력창에 붙여 넣으세요.'
const COPY_FAILED = '복사가 안 됐어요. 위 글을 길게 눌러 전부 고른 뒤 복사해 주세요.'

async function copyOnly() {
  copied.value = (await copyText(props.prompt)) ? 'ok' : 'fail'
  // 화면 낭독기에는 공용 알림 칸으로 알린다(src/lib/announce.ts)
  announce(copied.value === 'ok' ? COPIED : COPY_FAILED, copied.value === 'fail')
}
</script>

<template>
  <section>
    <h1>AI에게 보낼 글이 만들어졌어요</h1>
    <p class="lead">
      이 글을 AI에 붙여 넣으면, AI가 바로 답하지 않고 먼저 몇 가지를 물어봐요. 번호로 답하면 돼요.
    </p>

    <HelperSpot name="prompt" />
    <pre class="prompt" :class="{ 'tut-ring': ring('prompt') }" tabindex="0" aria-label="AI에게 보낼 글">{{ prompt }}</pre>

    <div class="actions">
      <HelperSpot name="review-next" />
      <button type="button" class="primary" :class="{ 'tut-ring': ring('review-next') }" @click="emit('next')">
        이 글을 AI에 붙여 넣으러 가기
      </button>
      <div class="row">
        <button type="button" class="secondary" @click="emit('back')">고치러 돌아가기</button>
        <button type="button" class="secondary" @click="copyOnly">복사만 하기</button>
      </div>
      <p v-if="copied === 'ok'" class="status">{{ COPIED }}</p>
      <p v-if="copied === 'fail'" class="status error">{{ COPY_FAILED }}</p>
    </div>
  </section>
</template>

<style scoped>
.prompt {
  margin: 28px 0 0;
  padding: 24px;
  max-height: 46vh;
  overflow: auto;
  background: var(--paper-2);
  border: 2px solid var(--line);
  border-radius: 12px;
  font-family: inherit;
  font-size: 18px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: keep-all;
  overflow-wrap: anywhere;
}
.actions {
  margin-top: 32px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.row .secondary {
  flex: 1 1 200px;
}
.status {
  margin: 4px 0 0;
  font-weight: 700;
}
.status.error {
  color: var(--error);
}
</style>
