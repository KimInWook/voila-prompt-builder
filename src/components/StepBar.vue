<script setup lang="ts">
defineProps<{ current: number }>()
const steps = ['적기', '확인하기', 'AI에 붙여 넣기']
</script>

<template>
  <nav class="stepbar" aria-label="진행 단계">
    <ol>
      <li
        v-for="(label, i) in steps"
        :key="label"
        :class="{ done: i + 1 < current, now: i + 1 === current }"
        :aria-current="i + 1 === current ? 'step' : undefined"
      >
        <span class="num">{{ i + 1 }}</span>
        <span class="label">{{ label }}</span>
      </li>
    </ol>
    <p class="count">{{ current }} / {{ steps.length }}</p>
  </nav>
</template>

<style scoped>
.stepbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
ol {
  display: flex;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--gray);
  font-size: 17px;
}
li + li::before {
  content: '';
  width: 20px;
  height: 2px;
  background: var(--line);
  margin-right: 4px;
}
.num {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid var(--line);
  font-weight: 700;
  font-size: 16px;
}
li.done .num {
  border-color: var(--ink);
  color: var(--ink);
}
li.now {
  color: var(--ink);
  font-weight: 700;
}
li.now .num {
  background: var(--accent);
  border-color: var(--ink);
  color: var(--ink);
}
.count {
  margin: 0;
  font-size: 17px;
  color: var(--gray);
  white-space: nowrap;
}
/* 좁은 화면: 지금 단계 이름만 보인다 */
@media (max-width: 560px) {
  li:not(.now) .label {
    display: none;
  }
}
</style>
