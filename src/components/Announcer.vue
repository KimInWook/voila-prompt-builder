<script setup lang="ts">
// 화면 낭독기 알림 칸. 화면에 하나만 두고 처음부터 있게 한다(src/lib/announce.ts)
import { assertiveText, politeText } from '../lib/announce'
</script>

<template>
  <div class="sr-only">
    <p data-testid="announce-polite" aria-live="polite" aria-atomic="true">{{ politeText }}</p>
    <p data-testid="announce-assertive" aria-live="assertive" aria-atomic="true">{{ assertiveText }}</p>
  </div>
</template>
