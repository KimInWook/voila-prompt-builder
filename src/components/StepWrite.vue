<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { PromptInput } from '../lib/buildPrompt'
import { FIELD_LABEL, findSensitive, maskInput, type Field, type Finding } from '../lib/sensitive'
import { useGuide } from '../lib/guide'
import HelperSpot from './HelperSpot.vue'

const input = defineModel<PromptInput>({ required: true })
const emit = defineEmits<{ next: []; practice: [] }>()
// 연습 한 판 중이면 도우미가 비추는 곳(plan 1장 9~11). 평소에는 guide가 없다
const { guide, ring } = useGuide()

// 폼에 적은 것이 있으면 돌아왔을 때도 펼쳐 둔다 — 적은 내용이 사라진 것처럼 보이지 않게
const v = input.value
const showMore = ref(
  Boolean(v.audience || v.format || v.length || v.tone || v.reference || v.mustInclude || v.fileNames.length),
)
const fileInput = ref<HTMLInputElement | null>(null)
const missing = ref(false)
const taskBox = ref<HTMLTextAreaElement | null>(null)

// 시작을 돕는 예시. 갈래가 아니라, 누르면 입력창에 들어가고 고쳐 쓸 수 있다(handoff 2.5).
const examples = [
  '어제 회의 내용을 정리해서 팀에 공유하고 싶어요',
  '거래처 부탁을 정중하게 거절하는 메일을 쓰고 싶어요',
  '엑셀에서 두 표를 합치는 방법을 알고 싶어요',
  '손주 생일 카드에 쓸 짧은 글이 필요해요',
]

const choices = {
  format: ['메일', '표', '보고서', '목록', '상관없어요'],
  length: ['짧게', '보통', '길게'],
  tone: ['정중하게', '편하게', '공식적으로'],
}
type ChoiceKey = keyof typeof choices

function pickExample(text: string) {
  input.value.task = text
  missing.value = false
  taskBox.value?.focus()
}

// 한 번 더 누르면 고른 것을 푼다
function pick(key: ChoiceKey, value: string) {
  input.value[key] = input.value[key] === value ? '' : value
}

function onFiles(event: Event) {
  const files = (event.target as HTMLInputElement).files
  // 파일 이름만 읽는다. 내용은 읽지도 보내지도 않는다(handoff 2.4).
  const names = files ? Array.from(files, (f) => f.name) : []
  input.value.fileNames = names
  input.value.realFileNames = [...names]
}

// 민감정보 확인 (handoff 2.8) — '만들기'를 누를 때 한 번 묻는다
const findings = ref<Finding[]>([])
const checkPanel = ref<HTMLElement | null>(null)
// 확인 중에 글을 고치면 확인을 닫는다. 다시 '만들기'를 누르면 새로 검사한다
watch(input, () => (findings.value = []), { deep: true })

const FIELD_FOCUS: Record<Field, string> = {
  task: '#task',
  audience: '#audience',
  reference: '#reference',
  mustInclude: '#must',
  fileNames: '.file-button',
}

function maskAndContinue() {
  input.value = maskInput(input.value)
  findings.value = []
  emit('next')
}

async function editMyself() {
  const first = findings.value[0]
  findings.value = []
  if (!first) return
  if (first.field !== 'task') showMore.value = true
  await nextTick()
  document.querySelector<HTMLElement>(FIELD_FOCUS[first.field])?.focus()
}

function keepAsIs() {
  findings.value = []
  emit('next')
}

function submit() {
  if (!input.value.task.trim()) {
    missing.value = true
    taskBox.value?.focus()
    return
  }
  const found = findSensitive(input.value)
  if (found.length) {
    findings.value = found
    nextTick(() => checkPanel.value?.focus())
    return
  }
  emit('next')
}
</script>

<template>
  <section>
    <h1>AI에게 어떤 일을 맡기고 싶으세요?</h1>
    <p class="lead">아무렇게나 써도 돼요. 맞춤법도, 순서도 괜찮아요.</p>
    <button v-if="!guide" type="button" class="secondary practice-start" @click="emit('practice')">
      처음이세요? 먼저 연습해 보기
    </button>

    <HelperSpot name="task" />

    <label class="sr-only" for="task">하고 싶은 일</label>
    <textarea
      id="task"
      ref="taskBox"
      v-model="input.task"
      class="task"
      :class="{ 'tut-ring': ring('task') }"
      rows="4"
      placeholder="예: 다음 주 회의 안내 문자를 보내고 싶어요"
      :aria-invalid="missing"
      aria-describedby="privacy task-error"
      @input="missing = false"
    ></textarea>
    <p v-if="missing" id="task-error" class="error" role="alert">하고 싶은 일을 한 줄만 적어 주세요.</p>
    <p id="privacy" class="privacy">
      여기 적은 내용은 나중에 붙여 넣을 AI 회사로 가요. 회사 이름이나 개인정보는 빼고 적어 주세요.
    </p>

    <div class="examples">
      <p class="small">이렇게 시작해 볼 수도 있어요</p>
      <ul>
        <li v-for="ex in examples" :key="ex">
          <button type="button" class="chip" @click="pickExample(ex)">{{ ex }}</button>
        </li>
      </ul>
    </div>

    <HelperSpot name="more" />
    <details class="more" :open="showMore" @toggle="showMore = ($event.target as HTMLDetailsElement).open">
      <summary :class="{ 'tut-ring': ring('more') }">더 자세히 적기 <span class="optional">(안 적어도 돼요)</span></summary>

      <div class="fields">
        <div class="field">
          <label for="audience">누가 보나요?</label>
          <input id="audience" v-model="input.audience" type="text" placeholder="예: 팀장님, 고객, 나" />
        </div>

        <fieldset class="field">
          <legend>어떤 모양으로 받을까요?</legend>
          <div class="options">
            <button
              v-for="v in choices.format"
              :key="v"
              type="button"
              class="option"
              :aria-pressed="input.format === v"
              @click="pick('format', v)"
            >{{ v }}</button>
          </div>
        </fieldset>

        <fieldset class="field">
          <legend>얼마나 길게요?</legend>
          <div class="options">
            <button
              v-for="v in choices.length"
              :key="v"
              type="button"
              class="option"
              :aria-pressed="input.length === v"
              @click="pick('length', v)"
            >{{ v }}</button>
          </div>
        </fieldset>

        <fieldset class="field">
          <legend>어떤 말투로요?</legend>
          <div class="options">
            <button
              v-for="v in choices.tone"
              :key="v"
              type="button"
              class="option"
              :aria-pressed="input.tone === v"
              @click="pick('tone', v)"
            >{{ v }}</button>
          </div>
        </fieldset>

        <div class="field">
          <label for="reference">참고할 내용</label>
          <textarea id="reference" v-model="input.reference" rows="3" placeholder="예: 지난번 회의에서 나온 이야기"></textarea>
        </div>

        <div class="field">
          <label for="must">꼭 들어가야 할 내용</label>
          <textarea id="must" v-model="input.mustInclude" rows="3" placeholder="예: 마감은 금요일"></textarea>
          <p class="small">이 두 칸도 AI 회사로 가요. 개인정보는 빼 주세요.</p>
        </div>

        <div class="field">
          <label for="files">함께 올릴 파일</label>
          <!-- 기본 파일 칸은 작고 폭이 고정돼 좁은 화면을 넘친다. 숨기고 큰 단추로 연다 -->
          <input id="files" ref="fileInput" class="sr-only" type="file" multiple tabindex="-1" @change="onFiles" />
          <button type="button" class="secondary file-button" @click="fileInput?.click()">
            {{ input.fileNames.length ? '파일 다시 고르기' : '파일 고르기' }}
          </button>
          <p v-if="input.fileNames.length" class="small">고른 파일: {{ input.fileNames.join(', ') }}</p>
          <p class="small">
            이 화면은 파일 이름만 적어 둬요. 파일은 마지막 단계에서 AI 창에 직접 올려 주세요.
          </p>
        </div>
      </div>
    </details>

    <div
      v-if="findings.length"
      ref="checkPanel"
      class="check"
      role="alertdialog"
      aria-labelledby="check-title"
      aria-describedby="check-desc"
      tabindex="-1"
    >
      <h2 id="check-title">잠깐만요, 개인정보로 보이는 게 있어요</h2>
      <p id="check-desc">AI 회사로 가기 전에 한 번 봐 주세요.</p>
      <ul class="found">
        <li v-for="(f, i) in findings.slice(0, 6)" :key="i">
          <strong>{{ f.kind }}</strong> <span class="value">{{ f.text }}</span>
          <span class="where">{{ FIELD_LABEL[f.field] }} 칸</span>
        </li>
      </ul>
      <p v-if="findings.length > 6" class="small">그 밖에 {{ findings.length - 6 }}개 더 있어요.</p>
      <p v-if="findings.some((f) => f.field === 'fileNames')" class="small">
        파일 이름은 AI에 올릴 때 그대로 보여요. 바꾸기를 누르면 글에서는 '(파일 1)'처럼 바뀌지만, 실제 파일은 이름을 바꿔서
        올려 주세요.
      </p>
      <p class="example">
        바꾸면 <span class="value">{{ findings[0]!.text }}</span> → <strong>({{ findings[0]!.kind }})</strong>처럼
        빈칸이 돼요.
      </p>
      <div class="check-actions">
        <button type="button" class="primary" @click="maskAndContinue">모두 바꾸고 계속하기</button>
        <button type="button" class="secondary" @click="editMyself">직접 고치기</button>
        <button type="button" class="secondary plain" @click="keepAsIs">괜찮아요, 그대로 갈게요</button>
      </div>
    </div>

    <div v-else class="actions">
      <HelperSpot name="make" />
      <button type="button" class="primary" :class="{ 'tut-ring': ring('make') }" @click="submit">
        AI에게 보낼 글 만들기
      </button>
    </div>
  </section>
</template>

<style scoped>
.practice-start {
  margin-top: 20px;
  width: 100%;
  border-color: var(--ink);
}
.task {
  margin-top: 28px;
  font-size: 22px;
}
.error {
  margin: 10px 0 0;
  color: var(--error);
  font-weight: 700;
}
.privacy {
  margin: 12px 0 0;
  color: var(--gray);
  font-size: 17px;
}
.examples {
  margin-top: 32px;
}
.examples ul {
  list-style: none;
  margin: 10px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.chip {
  width: 100%;
  text-align: left;
  padding: 14px 18px;
  border: 2px solid var(--control-line);
  border-radius: 12px;
  background: var(--paper);
  font-size: 19px;
}
.chip:hover {
  border-color: var(--ink);
}
.more {
  margin-top: 36px;
  border-top: 2px solid var(--line);
  padding-top: 20px;
}
summary {
  cursor: pointer;
  font-size: 21px;
  font-weight: 700;
  padding: 6px 0;
}
.optional {
  font-weight: 400;
  color: var(--gray);
}
.fields {
  display: flex;
  flex-direction: column;
  gap: 28px;
  margin-top: 20px;
}
.field {
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
}
.field > label,
.field > legend {
  display: block;
  font-weight: 700;
  margin-bottom: 10px;
  padding: 0;
}
.options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.option {
  padding: 12px 20px;
  border: 2px solid var(--control-line);
  border-radius: 999px;
  background: var(--paper);
  font-size: 19px;
}
.option[aria-pressed='true'] {
  background: var(--accent-soft);
  border-color: var(--ink);
  font-weight: 700;
}
.field .small {
  margin: 8px 0 0;
}
.file-button {
  width: 100%;
}
.actions {
  margin-top: 40px;
}
.check {
  margin-top: 40px;
  padding: 24px;
  border: 2px solid var(--ink);
  border-radius: 14px;
  background: var(--accent-soft);
}
.check:focus {
  outline: none;
}
.check h2 {
  margin: 0;
  font-size: 24px;
  line-height: 1.35;
}
.check > p {
  margin: 8px 0 0;
}
.found {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.found li {
  padding: 12px 16px;
  background: var(--paper);
  border-radius: 10px;
  overflow-wrap: anywhere;
}
.found .value {
  margin-left: 6px;
}
.found .where {
  display: block;
  font-size: 16px;
  color: var(--gray);
}
.check .small {
  margin-top: 12px;
}
.check .example {
  margin: 16px 0 0;
  overflow-wrap: anywhere;
}
.check-actions {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.plain {
  border-color: transparent;
  background: transparent;
  text-decoration: underline;
}
</style>
