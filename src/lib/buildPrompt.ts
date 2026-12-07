// AI에게 보낼 글(프롬프트)을 만든다.
// 빌더는 AI를 부르지 않는다. 이 글을 쓰는 사람이 자기 AI에 붙여 넣으면, 그 AI가 먼저 되묻는다(handoff 2.3 · 2.5).

export interface PromptInput {
  task: string
  audience: string
  format: string
  length: string
  tone: string
  reference: string
  mustInclude: string
  fileNames: string[]
}

export const emptyInput = (): PromptInput => ({
  task: '',
  audience: '',
  format: '',
  length: '',
  tone: '',
  reference: '',
  mustInclude: '',
  fileNames: [],
})

export function buildPrompt(input: PromptInput): string {
  const decided: string[] = []
  if (input.audience.trim()) decided.push(`- 받는 사람(볼 사람): ${input.audience.trim()}`)
  if (input.format) decided.push(`- 결과 모양: ${input.format}`)
  if (input.length) decided.push(`- 길이: ${input.length}`)
  if (input.tone) decided.push(`- 말투: ${input.tone}`)

  const parts: string[] = [
    '지금부터 제가 하고 싶은 일을 도와주세요. 바로 결과를 만들지 말고, 먼저 저에게 물어봐 주세요.',
    '',
    '[하고 싶은 일]',
    input.task.trim(),
  ]

  if (decided.length) parts.push('', '[제가 이미 정한 것 — 다시 묻지 마세요]', ...decided)
  if (input.reference.trim()) parts.push('', '[참고할 내용]', input.reference.trim())
  if (input.mustInclude.trim()) parts.push('', '[꼭 들어가야 할 내용]', input.mustInclude.trim())
  if (input.fileNames.length) {
    parts.push(
      '',
      '[함께 올린 파일 — 이 대화에 첨부했어요. 참고해 주세요]',
      ...input.fileNames.map((name) => `- ${name}`),
    )
  }

  parts.push(
    '',
    '[이렇게 진행해 주세요]',
    '1. 위 내용을 읽고, 좋은 결과를 내는 데 꼭 필요한데 비어 있거나 애매한 것을 골라 주세요.',
    '2. 질문은 한 번에 하나씩만 해 주세요. 제 답을 듣고 다음 질문을 해 주세요.',
    '3. 질문마다 번호를 붙인 보기를 2~4개 주세요. 저는 번호로만 답해도 되고, 직접 적어도 됩니다.',
    '4. 질문은 많아야 3개까지만 해 주세요. 그 밖에 정할 것은 무난하게 정하되, 결과를 주기 전에 "이렇게 정했어요"라고 알려 주세요. 바꾸고 싶으면 제가 말할게요.',
    '5. 어려운 말이나 전문용어 없이, 쉬운 존댓말로 짧게 물어봐 주세요.',
    '6. 제 이름 · 연락처 · 회사 이름 같은 개인정보나 회사 기밀은 묻지 마세요.',
    '7. 질문이 끝나면 결과를 만들어 주세요.',
    '',
    '첫 번째 질문부터 시작해 주세요.',
  )

  return parts.join('\n')
}
