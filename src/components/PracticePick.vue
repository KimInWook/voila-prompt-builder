<script setup lang="ts">
// 연습 0: 예시 고르기(plan 1장 5 · 4장 1). 어르신 · 직장인 각자 처지에 맞는 것을 고른다.
import { PRACTICE_EXAMPLES } from '../lib/practice'
import { useGuide } from '../lib/guide'
import HelperSpot from './HelperSpot.vue'

const emit = defineEmits<{ pick: [id: string] }>()
const { ring } = useGuide()
</script>

<template>
  <section>
    <h1>연습할 일을 골라 주세요</h1>
    <p class="lead">연습이라 진짜 AI로는 가지 않아요. 마음 편히 눌러 보세요.</p>

    <HelperSpot name="pick" />
    <ul class="examples" :class="{ 'tut-ring': ring('pick') }">
      <li v-for="ex in PRACTICE_EXAMPLES" :key="ex.id">
        <button type="button" class="example" @click="emit('pick', ex.id)">
          <span class="who">{{ ex.who }}</span>
          {{ ex.title }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.examples {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.example {
  width: 100%;
  text-align: left;
  padding: 20px 24px;
  border: 2px solid var(--ink);
  border-radius: 14px;
  background: var(--paper);
  font-size: 22px;
  font-weight: 700;
}
.example:hover {
  background: var(--accent-soft);
}
.who {
  display: block;
  font-size: 17px;
  font-weight: 400;
  color: var(--gray);
}
</style>
