// 화면 낭독기에 알릴 문장(.claude/plans/accessibility.md 2.1).
// 알림 칸이 내용과 함께 새로 생기면 낭독기에 따라 읽지 않는다. 그래서 처음부터 있는 칸 하나(Announcer.vue)에
// 문장만 바꿔 넣는다. 같은 문장을 다시 알릴 때도 읽히도록 한 번 비운 뒤 넣는다.
import { ref } from 'vue'

export const politeText = ref('')
export const assertiveText = ref('')

type Kind = 'polite' | 'assertive'
const timers: Record<Kind, number | undefined> = { polite: undefined, assertive: undefined }
// 거의 동시에 들어온 문장(예: 복사됨 + 다음 안내)은 이어 붙여 한 번에 알린다. 하나가 다른 것을 지우지 않게
const pending: Record<Kind, string[]> = { polite: [], assertive: [] }

/** 화면 낭독기에 문장을 알린다. 오류처럼 바로 들어야 하는 것은 urgent */
export function announce(text: string, urgent = false) {
  const key: Kind = urgent ? 'assertive' : 'polite'
  const target = urgent ? assertiveText : politeText
  pending[key].push(text)
  target.value = ''
  window.clearTimeout(timers[key])
  timers[key] = window.setTimeout(() => {
    target.value = pending[key].join(' ')
    pending[key] = []
  }, 100)
}
