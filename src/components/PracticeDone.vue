<script setup lang="ts">
// 연습을 마친 화면(plan 1장 8). '진짜로 해 보기'는 빈 본 화면으로 보낸다.
import { useGuide } from '../lib/guide'
import HelperSpot from './HelperSpot.vue'

const emit = defineEmits<{ real: [] }>()
const { ring } = useGuide()
</script>

<template>
  <section>
    <h1>연습을 마쳤어요</h1>
    <p class="lead">진짜로 할 때도 순서는 똑같아요.</p>

    <ol class="recap tut-keep">
      <li>하고 싶은 일을 적어요</li>
      <li>AI에게 보낼 글을 만들어요</li>
      <li>쓰시는 AI에 붙여 넣어요</li>
      <li>AI가 물어보면 번호로 답해요</li>
    </ol>

    <HelperSpot name="finish" />
    <button type="button" class="primary" :class="{ 'tut-ring': ring('finish') }" @click="emit('real')">
      진짜로 해 보기
    </button>
  </section>
</template>

<style scoped>
.recap {
  margin: 28px 0 0;
  padding: 20px 20px 20px 48px;
  background: var(--paper-2);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-weight: 600;
}
</style>
