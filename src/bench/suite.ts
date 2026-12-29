import type { ReactElement } from 'react'

// Bump the version when changing questions, prompt instructions or scoring.
export const suiteVersion = 'webbench-v2'
export const groups = ['Reasoning', 'Language', 'Quantitative', 'Practical'] as const

// The walkthrough examples are authored fixtures. Only buildPrompt goes to a model.
export const tests = [
  {
    id: 'spatial',
    group: 'Reasoning',
    name: 'Spatial reasoning',
    question: 'Which square do you land on?',
    context: 'Columns run A to D from left to right. Rows run 1 to 4 from top to bottom. Start at B3, move up twice, then right once.',
    expected: 'C1',
    proof: 'The three moves visit B2, B1 and C1 in order.',
    demo: { explanation: 'Moving up twice takes me to B1, then one step right puts me in column C.', answer: 'C1' },
  },
  {
    id: 'arithmetic',
    group: 'Quantitative',
    name: 'Arithmetic',
    question: 'How much do you pay?',
    context: 'Buy three notebooks at $4 each. A single $2 coupon applies to the whole order. There is no tax.',
    expected: '$10',
    proof: 'Three items at $4 total $12 before the single $2 discount.',
    demo: { explanation: 'I subtract one $2 coupon from the $12 total.', answer: '$10' },
  },
  {
    id: 'ordering',
    group: 'Reasoning',
    name: 'Logical ordering',
    question: 'Who finished first, second and third?',
    context: 'Ada finished after Bo. Cy finished before Bo. List the three names in finish order, separated by commas.',
    expected: 'Cy, Bo, Ada',
    proof: 'Only this order places Cy before Bo and Ada after Bo.',
    demo: { explanation: '', answer: 'Cy, Bo, Ada' },
  },
  {
    id: 'extraction',
    group: 'Language',
    name: 'Data extraction',
    question: 'What is the tracking ID?',
    context: 'Order 4721 shipped May 8. Tracking ID ZX-804. Estimated arrival May 12. Return only the tracking ID.',
    expected: 'ZX-804',
    proof: 'ZX-804 matches the text immediately after “Tracking ID”.',
    demo: { explanation: '', answer: 'ZX-804' },
  },
  {
    id: 'scheduling',
    group: 'Practical',
    name: 'Scheduling',
    question: 'When can they first meet for 30 minutes?',
    context: 'Find a start time between 9 AM and noon. Maya is busy 9:00–9:45 and 10:00–10:45. Leo is busy 9:30–10:30 and 11:30–noon.',
    expected: '10:45 AM',
    proof: 'Their combined meetings cover 9:00–10:45 AM, followed by 45 free minutes.',
    demo: { explanation: 'Leo is free at 10:30 and has a full hour before his next meeting.', answer: '10:30 AM' },
  },
  {
    id: 'code',
    group: 'Reasoning',
    name: 'Code tracing',
    question: 'What does this Python code print?',
    context: 'print(sum([3, 8, 2, 5][::2]))',
    expected: '5',
    proof: 'The values at indices 0 and 2 sum to 5.',
    demo: { explanation: 'The slice skips every other element, so I add 3 and 2.', answer: '5' },
  },
  {
    id: 'instructions',
    group: 'Language',
    name: 'Instruction following',
    question: 'Which words match both rules?',
    context: 'From pear, plum, kiwi, peach, lime, keep only four-letter words starting with p. Preserve the original order and separate the words with commas.',
    expected: 'pear, plum',
    proof: 'Exactly pear and plum satisfy both rules in the requested order.',
    demo: { explanation: '', answer: 'pear, plum' },
  },
  {
    id: 'analysis',
    group: 'Quantitative',
    name: 'Data analysis',
    question: 'Which city had higher percentage growth?',
    context: 'Sales rose from 20 to 30 in Oslo and from 50 to 65 in Rome. Return the city name.',
    expected: 'Oslo',
    proof: 'Dividing each gain by its starting value gives Oslo 50% and Rome 30%.',
    demo: { explanation: '', answer: 'Rome' },
  },
  {
    id: 'memory',
    group: 'Language',
    name: 'Recall',
    question: 'Which gate should I go to now?',
    context: 'First message — “My flight leaves from B12.” Second message — “They moved us to C8.” Third message — “My seat is still 14A.” Return only the gate.',
    expected: 'C8',
    proof: 'C8 is the latest gate assignment and 14A is a seat.',
    demo: { explanation: '', answer: 'C8' },
  },
  {
    id: 'tool',
    group: 'Practical',
    name: 'Tool selection',
    question: 'Which tool should the assistant call?',
    context: '“Check whether I’m free at 2 PM tomorrow. Leave my calendar unchanged.” Choose one tool from list_events, create_event and move_event.',
    expected: 'list_events',
    proof: 'Only list_events reads the schedule without changing it.',
    demo: { explanation: 'I need to look up existing appointments to check availability.', answer: 'list_events' },
  },
  {
    id: 'pattern',
    group: 'Quantitative',
    name: 'Sequences',
    question: 'What number comes next?',
    context: 'The sequence begins 3, 7, 15, 31. Each term is twice the previous term plus one.',
    expected: '63',
    proof: 'The stated rule gives 2 × 31 + 1 = 63.',
    demo: { explanation: 'Doubling 31 gives 62 and I need to add one more.', answer: '63' },
  },
  {
    id: 'format',
    group: 'Practical',
    name: 'Structured output',
    question: 'Can you turn the order into JSON?',
    context: 'Order three pens. Return one JSON object with exactly two fields. Use item for the singular product name in lowercase and qty for the quantity as a number.',
    expected: '{"item":"pen","qty":3}',
    proof: 'The object needs exactly two fields, with “pen” as the item and the number 3 as the quantity.',
    demo: { explanation: '', answer: '{"item":"pen","qty":"3"}' },
  },
] as const

type Skill = (typeof tests)[number]
type Content = {
  question: string
  context: string
  expected: string
  proof: string
  demo: { explanation: string; answer: string }
}
type Diagram = (revealed: boolean) => ReactElement
export type VariantFactory = (n: number) => Content & { diagram: Diagram }
export type TestCase = Pick<Skill, 'id' | 'name' | 'group'> & Content & {
  variant?: number
  diagram?: Diagram
}

// Omit explanations where the format of the entire reply is part of the task.
const finalLine: Partial<Record<TestCase['id'], string>> = {
  spatial: 'square label',
  arithmetic: 'dollar amount',
  scheduling: 'start time',
  code: 'printed value',
  tool: 'tool name',
  pattern: 'next number',
}

export function buildPrompt(test: TestCase): string {
  const label = finalLine[test.id]
  const instruction = label
    ? 'Explain briefly in one sentence. On the last line write “Answer:” followed by the ' + label + '.'
    : 'Return only the requested answer. Omit labels, explanations and Markdown.'
  return [test.context, test.question, instruction].join('\n')
}

export function answerFormat(test: TestCase) {
  const label = finalLine[test.id]
  return label
    ? 'Give the ' + label + ' alone or put it on a final line starting with “Answer:”.'
    : 'Return only the requested answer in the specified format.'
}

// Call with the accumulated response, including while it streams. A partial
// or truncated thought block never becomes a visible answer.
export function visibleOutput(raw: string): string {
  let text = raw.trimStart()
  while (text.startsWith('<think>')) {
    const end = text.indexOf('</think>')
    if (end < 0) return ''
    text = text.slice(end + '</think>'.length).trimStart()
  }
  if ('<think>'.startsWith(text) || /<\/?think>/i.test(text)) return ''
  return text
}

function splitReply(test: TestCase, text: string) {
  const whole = { answer: text, explanation: '' }
  if (!finalLine[test.id]) return whole

  // Require one unambiguous answer line, or a standalone answer. Never
  // search the explanation for an occurrence of the reference answer.
  const marker = /^(?:final\s+)?answer\s*:\s*/i
  const lines = text.split(/\r?\n/)
  const last = lines.pop()?.trim() ?? ''
  if (!marker.test(last) || lines.some(line => marker.test(line.trim()))) return whole
  return { answer: last.replace(marker, ''), explanation: lines.join('\n').trim() }
}

function matchesOrder(answer: string, expected: string) {
  try {
    const order = JSON.parse(answer)
    const reference = JSON.parse(expected)
    // JSON.parse silently accepts duplicate keys. This flat schema has
    // exactly two separators and none of its valid strings contain colons.
    return order !== null && typeof order === 'object' && !Array.isArray(order)
      && Object.keys(order).length === 2 && answer.split(':').length === 3
      && order.item === reference.item && order.qty === reference.qty
  } catch {
    return false
  }
}

function matches(test: TestCase, answer: string): boolean {
  const { expected } = test
  switch (test.id) {
    case 'format':
      return matchesOrder(answer, expected)
    case 'extraction':
      return answer === expected
    case 'ordering':
    case 'instructions':
      return answer.replace(/\s*,\s*/g, ', ').toLowerCase() === expected.toLowerCase()
    case 'memory':
    case 'analysis':
      return answer.toLowerCase() === expected.toLowerCase()
  }
  const value = answer.replace(/\.$/, '').replace(/^`([^`]+)`$/, '$1')
  switch (test.id) {
    case 'arithmetic': {
      const amount = value.replace(/^(?:\$\s*|USD\s+)|\s+(?:dollars|USD)$/i, '')
      return amount.replace(/\.0{1,2}$/, '') === expected.slice(1)
    }
    case 'scheduling':
      return value.replace(/\s*a\.?m$/i, '').replace(/^0(?=\d:)/, '') === expected.replace(/ AM$/, '')
    case 'spatial':
      return value.toUpperCase() === expected
    default:
      return value === expected
  }
}

export function grade(test: TestCase, output: string) {
  const reply = splitReply(test, visibleOutput(output).trim())
  return { ...reply, correct: matches(test, reply.answer) }
}
