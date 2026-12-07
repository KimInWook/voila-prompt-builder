// 민감정보로 보이는 것을 찾는다(handoff 2.8). 브라우저 안에서만 검사하고, 어디로도 보내지 않는다.
// 모양으로만 찾으므로 놓치거나 잘못 걸릴 수 있다. 그래서 '그대로 갈게요' 길을 늘 함께 둔다.

import type { PromptInput } from './buildPrompt'

export type Kind =
  | '주민등록번호'
  | '카드번호'
  | '운전면허번호'
  | '여권번호'
  | '전화번호'
  | '이메일'
  | '계좌번호'
  | '주소'
  | '회사 이름'

interface Rule {
  /** null이면 그 자리를 차지만 하고 민감정보로 보지 않는다(날짜처럼 다른 규칙에 잘못 걸리는 것) */
  kind: Kind | null
  pattern: RegExp
}

const H = '가-힣'
// 이름 뒤에 붙는 조사. '삼성전자와'는 잡고 '전자레인지'는 잡지 않으려고 쓴다
const PARTICLE = '(?:와|과|의|에|은|는|이|가|을|를|로|도|만|랑|하고|에서|께)'

// 위에 있는 규칙이 먼저 잡는다. 한 번 잡힌 자리는 아래 규칙이 다시 잡지 않는다.
const RULES: Rule[] = [
  // 날짜(2026-12-07, 2026.12.07)는 계좌번호로 잘못 걸리지 않게 먼저 비켜 둔다
  { kind: null, pattern: /(?<!\d)(?:19|20)\d{2}[-.](?:0?[1-9]|1[0-2])[-.](?:0?[1-9]|[12]\d|3[01])(?!\d)/g },
  // 주민등록번호 · 외국인등록번호: 앞 6자리 + 뒤 7자리(첫 자리 1~8)
  { kind: '주민등록번호', pattern: /(?<!\d)\d{6}\s?-?\s?[1-8]\d{6}(?!\d)/g },
  { kind: '카드번호', pattern: /(?<!\d)\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}(?!\d)/g },
  { kind: '운전면허번호', pattern: /(?<!\d)\d{2}-\d{2}-\d{6}-\d{2}(?!\d)/g },
  // 여권번호: 영문 1자 + 숫자 8자리, 또는 새 여권(영문 1 + 숫자 3 + 영문 1 + 숫자 4)
  { kind: '여권번호', pattern: /(?<![A-Za-z0-9])[A-Z](?:\d{8}|\d{3}[A-Z]\d{4})(?![A-Za-z0-9])/g },
  // 전화번호: 010-1234-5678, 02-123-4567, 01012345678, +82 10-1234-5678
  {
    kind: '전화번호',
    pattern: /(?<!\d)(?:\+82[-\s]?0?\d{1,2}|0\d{1,2})[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/g,
  },
  { kind: '이메일', pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  // 계좌번호: 숫자 묶음 서너 개를 '-'로 이은 것(전화번호 · 주민번호가 먼저 잡힌 뒤 남은 것)
  { kind: '계좌번호', pattern: /(?<![\d-])\d{2,6}-\d{2,6}-\d{2,7}(?:-\d{1,3})?(?![\d-])/g },
  // 주소: 도로명(○○로 12, ○○길 3-4), 지번(○○동 123-4), 아파트 동 · 호
  // 숫자 뒤에 개 · 시 · 분 · 번 같은 말이 붙으면 주소가 아니라고 본다('메일로 2개', '자동으로 3시')
  {
    kind: '주소',
    pattern: new RegExp(
      `[${H}0-9]{1,}(?:로|길)\\s?\\d+(?:-\\d+)?(?:번길\\s?\\d+)?(?![${H}%0-9])` +
        `|[${H}]{2,}동\\s?\\d+(?:-\\d+)?(?:\\s?번지)?(?![${H}%0-9])` +
        `|[${H}A-Za-z0-9]+(?:아파트|빌라|오피스텔)\\s?\\d+동(?:\\s?\\d+호)?` +
        `|(?<![0-9])\\d{1,4}동\\s?\\d{1,4}호`,
      'g',
    ),
  },
  // 회사 · 기관 이름: (주) · ㈜ · 주식회사 · 재단 · 사단, 또는 흔한 업종 끝말
  {
    kind: '회사 이름',
    pattern: new RegExp(
      `(?:\\(주\\)|㈜|\\(재\\)|\\(사\\)|주식회사|재단법인|사단법인)\\s?[${H}A-Za-z0-9]+` +
        `|[${H}A-Za-z0-9]+\\s?(?:\\(주\\)|㈜|주식회사)` +
        `|[${H}]{2,}(?:전자|건설|물산|화학|제약|증권|은행|그룹|홀딩스|공단)(?=$|[^${H}]|${PARTICLE})`,
      'g',
    ),
  },
]

export type Field = 'task' | 'audience' | 'reference' | 'mustInclude' | 'fileNames'

export const FIELD_LABEL: Record<Field, string> = {
  task: '하고 싶은 일',
  audience: '누가 보나요',
  reference: '참고할 내용',
  mustInclude: '꼭 들어가야 할 내용',
  fileNames: '파일 이름',
}

export interface Finding {
  field: Field
  kind: Kind
  text: string
}

function findIn(text: string): { kind: Kind; text: string; start: number; end: number }[] {
  const taken: { start: number; end: number }[] = []
  const found: { kind: Kind; text: string; start: number; end: number }[] = []
  for (const rule of RULES) {
    for (const m of text.matchAll(rule.pattern)) {
      const start = m.index ?? 0
      const end = start + m[0].length
      if (taken.some((t) => start < t.end && end > t.start)) continue
      taken.push({ start, end })
      if (rule.kind) found.push({ kind: rule.kind, text: m[0], start, end })
    }
  }
  return found.sort((a, b) => a.start - b.start)
}

/** 글 안의 민감정보 모양을 '(전화번호)'처럼 바꾼다 */
export function maskText(text: string): string {
  let out = text
  for (const f of findIn(text).reverse()) out = out.slice(0, f.start) + `(${f.kind})` + out.slice(f.end)
  return out
}

const TEXT_FIELDS: Exclude<Field, 'fileNames'>[] = ['task', 'audience', 'reference', 'mustInclude']

export function findSensitive(input: PromptInput): Finding[] {
  const findings: Finding[] = []
  for (const field of TEXT_FIELDS) {
    for (const f of findIn(input[field])) findings.push({ field, kind: f.kind, text: f.text })
  }
  for (const name of input.fileNames) {
    for (const f of findIn(name)) findings.push({ field: 'fileNames', kind: f.kind, text: f.text })
  }
  return findings
}

/** 찾은 것을 모두 바꾼 입력을 돌려준다. 걸린 파일 이름은 '(파일 1).xlsx'처럼 바꾼다 */
export function maskInput(input: PromptInput): PromptInput {
  const next: PromptInput = { ...input, realFileNames: [...input.realFileNames] }
  for (const field of TEXT_FIELDS) next[field] = maskText(input[field])
  next.fileNames = input.fileNames.map((name, i) => {
    if (!findIn(name).length) return name
    const dot = name.lastIndexOf('.')
    const ext = dot > 0 ? name.slice(dot) : ''
    return `(파일 ${i + 1})${ext}`
  })
  return next
}
