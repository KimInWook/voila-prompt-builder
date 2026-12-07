// 도우미 안내를 소리 내어 읽는다(.claude/plans/tutorial-practice.md 1장 14 · 3.1).
// 브라우저에 들어 있는 읽기 기능만 쓴다. 처음에는 꺼져 있고, 켜면 이 탭 안에서만 켜진 채로 둔다(저장하지 않음).
// 읽는 것은 미리 적어 둔 안내 문장뿐이다. 사용자가 적은 글은 읽지 않는다.
import { ref } from 'vue'

export const soundOn = ref(false)
export const speaking = ref(false)
/** 한국어 목소리가 있는 기기에서만 '소리로 듣기' 단추를 보인다 */
export const canSpeak = ref(false)

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

function koreanVoice() {
  return synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith('ko')) ?? null
}

if (synth) {
  const check = () => (canSpeak.value = Boolean(koreanVoice()))
  check()
  // 목소리 목록은 늦게 채워지는 브라우저가 많다
  synth.addEventListener?.('voiceschanged', check)
}

export function speak(text: string) {
  const voice = koreanVoice()
  if (!synth || !voice) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = 0.9
  u.onstart = () => (speaking.value = true)
  u.onend = u.onerror = () => (speaking.value = false)
  synth.speak(u)
}

export function stopSpeaking() {
  synth?.cancel()
  speaking.value = false
}
