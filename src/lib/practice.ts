// 연습 한 판의 예시와 연습용 AI 각본(.claude/plans/tutorial-practice.md 3장 · 4장).
// 연습용 AI는 AI를 부르지 않는다. 미리 적어 둔 질문 두 개와 결과만 보여 준다.
import { buildPrompt, emptyInput } from './buildPrompt'
import type { GuideStep } from './guide'

export interface Choice {
  label: string
  /** 결과 위 '이렇게 정했어요'에 들어갈 말 */
  decided: string
}

export interface Question {
  ask: string
  topic: string
  choices: Choice[]
}

export interface PracticeExample {
  id: string
  /** 고르는 화면에 보이는 이름 */
  title: string
  who: string
  task: string
  questions: [Question, Question]
  /** 두 답(고른 보기 번호, 0부터. 직접 적은 답은 -1)으로 결과 본문을 만든다 */
  result(a: number, b: number): string
}

const UNSURE = '잘 모르겠어요. 알아서 정해 주세요'

export const PRACTICE_EXAMPLES: PracticeExample[] = [
  {
    id: 'card',
    title: '손주 생일 카드에 쓸 짧은 글',
    who: '집에서',
    task: '손주 생일 카드에 쓸 짧은 글이 필요해요',
    questions: [
      {
        ask: '생일 카드를 받을 손주는 몇 살쯤인가요?',
        topic: '받는 손주',
        choices: [
          { label: '유치원 다니는 나이', decided: '유치원 다니는 손주' },
          { label: '초등학생', decided: '초등학생 손주' },
          { label: '중학생이나 그보다 큰 손주', decided: '중학생 이상 손주' },
          { label: UNSURE, decided: '초등학생 손주 (알아서 정했어요)' },
        ],
      },
      {
        ask: '어떤 느낌의 글이면 좋을까요?',
        topic: '글 느낌',
        choices: [
          { label: '따뜻하고 다정하게', decided: '따뜻하고 다정하게' },
          { label: '재미있고 밝게', decided: '재미있고 밝게' },
          { label: '짧고 담백하게', decided: '짧고 담백하게' },
          { label: UNSURE, decided: '따뜻하고 다정하게 (알아서 정했어요)' },
        ],
      },
    ],
    result(_a, b) {
      const body = [
        '(손주 이름)아, 생일 정말 축하해!\n네가 웃는 얼굴을 보면 할머니 할아버지는 하루 종일 기분이 좋단다.\n올해도 건강하고, 하고 싶은 것 마음껏 하면서 지내렴.\n늘 사랑한다.',
        '(손주 이름)아, 생일 축하해!\n벌써 한 살 더 먹었구나. 키도 마음도 쑥쑥 자라는 게 보여서 신기하고 기특해.\n생일 선물로 맛있는 거 같이 먹으러 가자!\n언제나 네 편이야.',
        '(손주 이름)아, 생일 축하한다.\n건강하게 잘 자라 줘서 고맙다.\n늘 응원한다.',
      ]
      return `${body[b] ?? body[0]}\n\n(보내는 분) 씀`
    },
  },
  {
    id: 'meeting',
    title: '회의 내용을 정리해 팀에 보내는 메일',
    who: '회사에서',
    task: '어제 회의 내용을 정리해서 팀에 공유하고 싶어요',
    questions: [
      {
        ask: '이 메일은 누가 받게 되나요?',
        topic: '받는 사람',
        choices: [
          { label: '우리 팀 사람들', decided: '우리 팀 사람들' },
          { label: '다른 팀도 함께', decided: '우리 팀과 다른 팀' },
          { label: '팀장님께만', decided: '팀장님' },
          { label: UNSURE, decided: '우리 팀 사람들 (알아서 정했어요)' },
        ],
      },
      {
        ask: '메일을 어떤 모양으로 쓸까요?',
        topic: '메일 모양',
        choices: [
          { label: '정한 것만 짧게 목록으로', decided: '정한 것만 짧게 목록으로' },
          { label: '회의 흐름을 순서대로 자세히', decided: '회의 흐름을 순서대로' },
          { label: '할 일과 마감을 표처럼', decided: '할 일과 마감 중심으로' },
          { label: UNSURE, decided: '정한 것만 짧게 목록으로 (알아서 정했어요)' },
        ],
      },
    ],
    result(a) {
      const greet = a === 2 ? '팀장님, 안녕하세요.' : '안녕하세요, 여러분.'
      return [
        '제목: (회의 날짜) 회의 내용 정리',
        '',
        greet,
        '(회의 날짜)에 있었던 회의 내용을 정리해 보내 드립니다.',
        '',
        '1. 정한 것',
        '- (정한 내용 1)',
        '- (정한 내용 2)',
        '',
        '2. 할 일',
        '- (할 일) — (맡은 사람), (마감 날짜)까지',
        '',
        '빠진 내용이나 고칠 곳이 있으면 알려 주세요.',
        '감사합니다.',
        '',
        '(보내는 사람) 드림',
      ].join('\n')
    },
  },
]

export const findExample = (id: string | null) => PRACTICE_EXAMPLES.find((e) => e.id === id) ?? PRACTICE_EXAMPLES[0]!

/** 연습에서 만들어지는 글. '대신 넣어 주기'도 이 글을 넣는다 */
export const practicePrompt = (ex: PracticeExample) => buildPrompt({ ...emptyInput(), task: ex.task })

/** 붙여 넣은 글이 이 빌더가 만든 글인지. 하고 싶은 일은 고쳐 썼을 수 있으므로 규칙 줄로 본다 */
export const isBuilderPrompt = (text: string) => text.includes('[먼저 이렇게 물어봐 주세요]')

/** 번호로 답했으면 그 보기, 아니면 직접 적은 답 */
export function readAnswer(q: Question, text: string): { index: number; decided: string } {
  const t = text.trim()
  const n = Number(t.replace(/[번.\s]/g, ''))
  if (Number.isInteger(n) && n >= 1 && n <= q.choices.length) return { index: n - 1, decided: q.choices[n - 1]!.decided }
  return { index: -1, decided: t }
}

export function questionText(q: Question, order: number): string {
  const nth = ['첫 번째', '두 번째'][order] ?? `${order + 1}번째`
  return `${nth} 질문이에요.\n${q.ask}\n\n${q.choices.map((c, i) => `${i + 1}. ${c.label}`).join('\n')}`
}

export function resultText(ex: PracticeExample, answers: { index: number; decided: string }[]): string {
  const decided = ex.questions.map((q, i) => `- ${q.topic}: ${answers[i]?.decided ?? ''}`).join('\n')
  return `이렇게 정했어요\n${decided}\n\n${ex.result(answers[0]?.index ?? 0, answers[1]?.index ?? 0)}\n\n고치고 싶은 곳이 있으면 말씀해 주세요.`
}

// 도우미 안내 각본 — 화면마다(1장 9~14)
export const GUIDE_STEPS: Record<'pick' | 'write' | 'review' | 'paste' | 'done' | 'ai', GuideStep[]> = {
  pick: [
    {
      spot: 'pick',
      text: '안녕하세요! 처음부터 끝까지 한 번 같이 해 봐요. 먼저 해 보고 싶은 일을 하나 눌러 주세요.',
    },
  ],
  write: [
    {
      spot: 'task',
      cheer: true,
      text: '고르신 일이 「하고 싶은 일」 칸에 적혀 있어요. 진짜로 할 때는 이 칸에 하고 싶은 일을 편하게 적으면 돼요. 맞춤법은 신경 쓰지 않아도 돼요.',
      confirm: '알겠어요',
    },
    {
      spot: 'more',
      text: '더 자세히 적고 싶으면 「더 자세히 적기」를 누르면 돼요. 안 적어도 괜찮아서, 지금은 그냥 넘어갈게요.',
      confirm: '알겠어요',
    },
    { spot: 'make', text: '이제 노란 「AI에게 보낼 글 만들기」 단추를 눌러 보세요.' },
  ],
  review: [
    {
      spot: 'prompt',
      cheer: true,
      text: '잘하셨어요! 이게 AI에게 보낼 글이에요. 다 읽지 않아도 돼요. AI가 바로 답하지 말고 먼저 물어보라는 부탁이 들어 있어요.',
      confirm: '알겠어요',
    },
    { spot: 'review-next', text: '「이 글을 AI에 붙여 넣으러 가기」 단추를 눌러 다음으로 가요.' },
  ],
  paste: [
    {
      spot: 'open',
      cheer: true,
      text: '마지막 단계예요. 진짜로 할 때는 이 자리에 ChatGPT 같은 AI 단추가 있어요. 지금은 「연습용 AI 열기」를 눌러 보세요. 글이 복사되고 새 탭이 열려요.',
    },
    {
      spot: 'back',
      text: '새 탭에서 연습을 다 하셨나요? 다 하셨으면 「연습용 AI에서 다 했어요」 단추를 눌러 주세요.',
    },
  ],
  done: [
    {
      spot: 'finish',
      cheer: true,
      text: '정말 잘하셨어요! 이게 전부예요. 적고, 만들고, AI에 붙여 넣고, 번호로 답하기. 이제 진짜로 해 볼까요?',
    },
  ],
  ai: [
    {
      spot: 'composer',
      text: '여기는 연습용 AI 창이에요. 진짜 AI 창도 이렇게 아래쪽에 글 쓰는 칸이 있어요. 먼저 「글 쓰는 칸」을 한 번 눌러 주세요.',
    },
    {
      spot: 'composer',
      cheer: true,
      text: "잘하셨어요! 이제 붙여 넣기를 해요. 컴퓨터는 Ctrl 키를 누른 채 V를 누르세요(맥은 ⌘ 키를 누른 채 V). 휴대폰은 칸을 길게 누르고 '붙여넣기'를 누르세요.",
    },
    { spot: 'send', cheer: true, text: '글이 들어갔어요! 이제 「보내기」 단추를 눌러요.' },
    {
      spot: 'composer',
      text: 'AI가 먼저 물어봤어요. 보기 중에서 고른 번호를 칸에 쓰고 보내기를 누르세요. 예를 들어 1을 쓰고 보내기를 누르면 돼요.',
    },
    {
      spot: 'composer',
      cheer: true,
      text: '잘하셨어요! 한 번 더 물어봤어요. 잘 모르겠으면 마지막 번호를 골라도 돼요. AI가 알아서 정해 줘요.',
    },
    {
      spot: 'result',
      cheer: true,
      text: '결과가 나왔어요! 위에는 AI가 정한 것, 그 아래에는 완성된 글이 있어요. (이름)처럼 괄호로 된 곳은 직접 채우면 돼요.',
      confirm: '알겠어요',
    },
    {
      spot: 'close',
      text: '연습 끝이에요! 이 탭을 닫으면 원래 화면으로 돌아가요. 「이 탭 닫고 돌아가기」 단추를 눌러 닫아 보세요. 휴대폰은 화면 아래쪽의 탭 단추를 눌러 이 탭을 닫아도 돼요.',
    },
  ],
}

/** 연습용 AI 탭 → 원래 탭으로 '다 했어요'를 알리는 통로(같은 사이트 안에서만) */
export const PRACTICE_CHANNEL = 'voila-practice'
