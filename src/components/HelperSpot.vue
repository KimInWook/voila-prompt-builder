<script setup lang="ts">
// 도우미가 나올 자리. 비추는 영역 바로 위에 둔다(plan 1장 11). 평소 화면에서는 아무것도 그리지 않는다.
import { useGuide } from '../lib/guide'
import HelperGuide from './HelperGuide.vue'

defineProps<{ name: string }>()
const { guide } = useGuide()
</script>

<template>
  <HelperGuide
    v-if="guide?.current.value?.spot === name"
    :key="guide.index.value"
    :text="guide.current.value.text"
    :confirm="guide.current.value.confirm"
    :cheer="guide.current.value.cheer"
    @confirm="guide.next()"
  >
    <slot />
  </HelperGuide>
</template>
