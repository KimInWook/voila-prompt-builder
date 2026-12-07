<script setup lang="ts">
// 도우미 캐릭터 — 머리글의 'Voilà!' 말풍선에 눈과 입을 달았다(plan 1장 9).
// 표정: 말하기(입이 열렸다 닫힘) · 가만히(웃음) · 칭찬(눈웃음)
defineProps<{ talking: boolean; cheer?: boolean }>()
</script>

<template>
  <svg class="character" :class="{ talking }" viewBox="0 0 100 84" aria-hidden="true" focusable="false">
    <g class="body">
      <path
        d="M34 6 H66 A28 28 0 0 1 66 62 H40 L26 78 L30 61.7 A28 28 0 1 1 34 6 Z"
        class="shape"
      />
      <circle cx="26" cy="40" r="5" class="cheek" />
      <circle cx="74" cy="40" r="5" class="cheek" />
      <template v-if="cheer && !talking">
        <path d="M32 31 Q38 23 44 31" class="line" />
        <path d="M56 31 Q62 23 68 31" class="line" />
      </template>
      <template v-else>
        <circle cx="38" cy="29" r="4.5" class="ink" />
        <circle cx="62" cy="29" r="4.5" class="ink" />
      </template>
      <ellipse v-if="talking" cx="50" cy="44" rx="7" ry="5.5" class="mouth ink" />
      <path v-else-if="cheer" d="M40 40 Q50 54 60 40 Z" class="ink grin" />
      <path v-else d="M42 41 Q50 49 58 41" class="line" />
    </g>
  </svg>
</template>

<style scoped>
.character {
  display: block;
  width: 76px;
  height: auto;
  flex: none;
  overflow: visible;
}
.body {
  transform: rotate(-8deg);
  transform-origin: 50% 50%;
  transform-box: fill-box;
}
.shape {
  fill: var(--accent);
  stroke: var(--ink);
  stroke-width: 3;
  stroke-linejoin: round;
}
.ink {
  fill: var(--ink);
}
.grin {
  stroke: var(--ink);
  stroke-width: 2;
  stroke-linejoin: round;
}
.cheek {
  fill: #ffad8f;
  opacity: 0.7;
}
.line {
  fill: none;
  stroke: var(--ink);
  stroke-width: 3;
  stroke-linecap: round;
}
/* 말하는 동안 입이 열렸다 닫힌다 */
.mouth {
  transform-box: fill-box;
  transform-origin: center;
  animation: talk 0.28s ease-in-out infinite alternate;
}
@keyframes talk {
  from {
    transform: scaleY(0.25);
  }
  to {
    transform: scaleY(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .mouth {
    animation: none;
  }
}
@media (max-width: 560px) {
  .character {
    width: 60px;
  }
}
</style>
