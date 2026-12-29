import { describe, expect, it } from 'vitest'
import { buildPrompt, grade, groups, tests, visibleOutput, type TestCase } from '../src/bench/suite'

function task(id: TestCase['id']) {
  const test = tests.find(item => item.id === id)
  if (!test) throw new Error('Missing task ' + id)
  return test
}

describe('benchmark content', () => {
  it('matches the visual reference answers and keeps each group balanced', () => {
    expect(tests).toHaveLength(12)
    expect(Object.fromEntries(tests.map(test => [test.id, test.expected]))).toEqual({
      spatial: 'C1',
      arithmetic: '$10',
      ordering: 'Cy, Bo, Ada',
      extraction: 'ZX-804',
      scheduling: '10:45 AM',
      code: '5',
      instructions: 'pear, plum',
      analysis: 'Oslo',
      memory: 'C8',
      tool: 'list_events',
      pattern: '63',
      format: '{"item":"pen","qty":3}',
    })
    expect(groups).toHaveLength(4)
    for (const group of groups) expect(tests.filter(test => test.group === group)).toHaveLength(3)
  })

  it('keeps answer keys and walkthroughs out of the prompt instructions', () => {
    for (const test of tests) {
      const prompt = buildPrompt(test)
      expect(prompt).toContain(test.context)
      expect(prompt).toContain(test.question)
      expect(prompt).not.toContain(test.proof)
      const instructions = prompt.slice(prompt.indexOf(test.question) + test.question.length)
      expect(instructions).not.toContain(test.expected)
      expect(instructions).not.toContain(test.demo.answer)
      if (test.demo.explanation) {
        expect(prompt).not.toContain(test.demo.explanation)
        expect(instructions).toContain('Answer:')
      } else {
        expect(instructions).toContain('Return only')
        expect(instructions).not.toContain('Answer:')
      }
    }
  })

  it('grades the walkthrough as written, including its three deliberate misses', () => {
    const misses = tests.filter(test => {
      const { explanation, answer } = test.demo
      const raw = explanation ? explanation + '\nAnswer: ' + answer : answer
      const result = grade(test, raw)
      expect(result).toMatchObject(test.demo)
      return !result.correct
    })
    expect(misses.map(test => test.id)).toEqual(['scheduling', 'analysis', 'format'])
  })
})

describe('response grading', () => {
  it('accepts each plain answer and rejects empty or ambiguous replies', () => {
    for (const test of tests) {
      expect(grade(test, '  ' + test.expected + '\n').correct).toBe(true)
      for (const raw of ['', '   ', 'Answer: ', test.expected + ' or something else', test.expected + '\n' + test.expected]) {
        expect(grade(test, raw).correct).toBe(false)
      }
    }
  })

  it('scores just the final answer and retains the model’s explanation separately', () => {
    const test = task('spatial')
    expect(grade(test, 'C1 looks close.\nAnswer: C2')).toEqual({
      explanation: 'C1 looks close.',
      answer: 'C2',
      correct: false,
    })
    expect(grade(test, 'I move right one square.\r\nFinal answer: c1.').correct).toBe(true)
    expect(grade(test, 'Answer: C2\nAnswer: C1').correct).toBe(false)
    expect(grade(test, 'Answer: C1\nActually, C2').correct).toBe(false)
  })

  it('keeps partial thoughts out of streaming output and grading', () => {
    const block = '<think>Answer: C1</think>'
    for (let length = 0; length <= block.length; length++) {
      const chunk = block.slice(0, length)
      expect(visibleOutput(chunk)).toBe('')
      expect(grade(task('spatial'), chunk).correct).toBe(false)
    }
    expect(visibleOutput('  ' + block + '\n Moving right ')).toBe('Moving right ')
    expect(grade(task('spatial'), block + '\nAnswer: C2')).toEqual({
      answer: 'C2', explanation: '', correct: false,
    })
    expect(grade(task('memory'), '<think> B12 </think> C8').correct).toBe(true)
  })

  const cases: [TestCase['id'], string[], string[]][] = [
    ['spatial', ['c1', 'Answer: C1'], ['C10', 'C1 or C2']],
    ['arithmetic', ['10', '$10.00', '10 dollars', 'USD 10.00'], ['10.01', '$100', '-$10', '10 cents']],
    ['ordering', ['Cy,Bo,Ada', 'cy, BO, ada'], ['Cy, Ada, Bo', 'Cy, Bo, Bo, Ada']],
    ['extraction', ['ZX-804'], ['4721', 'ZX804', 'ID: ZX-804', 'zx-804']],
    ['scheduling', ['10:45', '10:45am', '10:45 a.m.'], ['10:30', '10:45 PM', '10:30 or 10:45 AM']],
    ['code', ['Answer: 5', '`5`'], ['15', '3 + 2', '5.0']],
    ['instructions', ['pear,plum'], ['pear plum', 'pear, plum, peach', 'plum, pear']],
    ['analysis', ['oslo'], ['Rome', 'Rome or Oslo']],
    ['memory', ['c8'], ['C80', 'Gate C8', 'B12\nAnswer: C8']],
    ['tool', ['Answer: list_events'], ['list_events(2)', 'list_events and create_event', 'LIST_EVENTS']],
    ['pattern', ['63.'], ['630', '31 × 2 + 1 = 63']],
    ['format', ['{\n "qty": 3, "item": "pen"\n}'], [
      '{"qty": "3", "item": "pen"}',
      '{"item":"pen","qty":3,"price":4}',
      '{"item":"pen","qty":0,"qty":3}',
      '{"item":"Pen","qty":3}',
      'Answer: {"item":"pen","qty":3}',
      '[{"item":"pen","qty":3}]',
      'null',
    ]],
  ]
  it.each(cases)('checks %s with its own answer rules', (id, accepted, rejected) => {
    for (const raw of accepted) expect(grade(task(id), raw).correct, raw).toBe(true)
    for (const raw of rejected) expect(grade(task(id), raw).correct, raw).toBe(false)
  })
})
