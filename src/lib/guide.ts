// 연습 한 판의 도우미 안내 상태(.claude/plans/tutorial-practice.md 1장 9~14).
// 안내 하나 = '어디를(spot) 비추고 무엇이라 말하나'. 평소 화면에서는 안내가 없다(inject 결과가 null).
import { computed, inject, ref, watch, type ComputedRef, type InjectionKey, type Ref } from 'vue'

export interface GuideStep {
  /** 비출 곳의 이름. 화면 쪽에서 같은 이름으로 하이라이트와 도우미 자리를 잡는다 */
  spot: string
  text: string
  /** 설명만 하는 안내에는 '알겠어요' 같은 단추를 둔다. 없으면 해야 할 일을 하면 저절로 넘어간다 */
  confirm?: string
  /** 앞에서 해낸 일을 칭찬하며 시작하는 안내 */
  cheer?: boolean
}

export interface Guide {
  /** 안내가 있는 화면인가(연습 한 판 중) */
  active: ComputedRef<boolean>
  index: Ref<number>
  current: ComputedRef<GuideStep | null>
  next(): void
  /** 이 spot을 비추는 중인가 */
  is(spot: string): boolean
}

export const GUIDE: InjectionKey<Guide> = Symbol('guide')

export function createGuide(steps: () => GuideStep[]): Guide {
  const index = ref(0)
  const current = computed(() => steps()[index.value] ?? null)
  // 화면이 바뀌어 안내 목록이 바뀌면 처음 안내부터
  watch(steps, () => (index.value = 0))
  return {
    active: computed(() => steps().length > 0),
    index,
    current,
    next: () => index.value++,
    is: (spot) => current.value?.spot === spot,
  }
}

/** 단계 화면에서 쓰는 쪽. 평소 화면이면 guide가 null */
export function useGuide() {
  const provided = inject(GUIDE, null)
  const guide = provided?.active.value ? provided : null
  return {
    guide,
    ring: (spot: string) => provided?.is(spot) ?? false,
  }
}
