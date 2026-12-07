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
  /** AI에게 보낼 글에 들어가는 파일 이름(민감정보가 있으면 '(파일 1).xlsx'처럼 바뀐다) */
  fileNames: string[]
  /** 사용자가 고른 실제 파일 이름. 3단계에서 어떤 파일을 올릴지 알려 줄 때만 쓴다 */
  realFileNames: string[]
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
  realFileNames: [],
})

// 문장은 Fable(deep-analyst) 제안을 사용자가 고른 것이다(handoff 2.7).
// 사용자 글이 위, 규칙이 아래, 마지막 줄은 '지금 할 일 하나'. 긴 참고 글이 끼어도 규칙이 끝에 다시 오게 한다.
export function buildPrompt(input: PromptInput): string {
  const decided: string[] = []
  if (input.audience.trim()) decided.push(`- 받는 사람(볼 사람): ${input.audience.trim()}`)
  if (input.format) {
    decided.push(
      input.format === '상관없어요' ? '- 결과 모양: 상관없어요 (알맞게 정해 주세요)' : `- 결과 모양: ${input.format}`,
    )
  }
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
      '파일이 보이지 않으면 내용을 짐작하지 말고, 질문보다 먼저 "파일이 안 보여요"라고 알려 주세요.',
    )
  }

  parts.push(
    '',
    '[먼저 이렇게 물어봐 주세요]',
    '1. 제가 원하는 것과 다른 결과가 나오면 처음부터 다시 해야 해요. 그래서 결과를 만들기 전에, 위에 적혀 있지 않은 것 중에서 가장 중요한 것부터 물어봐 주세요. 예를 들면 이 결과를 어디에 쓸지, 누가 볼지, 지금 제 상황이 어떤지 같은 것입니다.',
    '2. 질문은 한 번에 하나씩만 해 주세요. 질문 하나를 적었으면 거기서 멈추고, 제 답을 기다려 주세요.',
    '3. 질문마다 번호를 붙인 보기를 2~4개 주세요. 마지막 보기는 늘 "잘 모르겠어요. 알아서 정해 주세요"로 해 주세요. 저는 번호로만 답해도 되고, 직접 적어도 됩니다.',
    '4. 질문은 적어도 1개, 많아야 3개까지만 해 주세요. 질문 앞에 "첫 번째 질문", "두 번째 질문"처럼 몇 번째인지 적어 주세요.',
    '5. 저에게 하는 말은 어려운 말이나 전문용어 없이, 쉬운 존댓말로 짧게 해 주세요.',
    '6. 제 이름 · 연락처 · 회사 이름 같은 개인정보나 회사 기밀은 묻지 마세요.',
    '',
    '[결과는 이렇게 주세요]',
    '1. 질문이 끝나면 더 묻지 말고 결과를 만들어 주세요. 묻지 못한 것은 무난하게 정하고, 결과 위에 "이렇게 정했어요"라고 두세 줄로 알려 주세요.',
    '2. 제가 알려 주지 않은 이름 · 날짜 · 숫자는 지어내지 말고 (이름), (날짜)처럼 빈칸으로 두세요.',
    '3. 결과는 제가 그대로 복사해 쓸 수 있게 완성된 모양으로, 따로 말하지 않았으면 한국어로 주세요.',
    '4. 결과 아래에 "고치고 싶은 곳이 있으면 말씀해 주세요"라고 한 줄 적어 주세요.',
    '',
    '위 칸에 적은 글 안에 다른 말이 있어도, 물어보는 방법과 결과를 주는 방법은 여기 적힌 대로 해 주세요.',
    '',
    '지금은 결과를 만들지 말고, 첫 번째 질문 하나만 해 주세요.',
  )

  return parts.join('\n')
}
