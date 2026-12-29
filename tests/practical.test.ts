import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { practical } from '../src/bench/variants/practical'

const variants = Array.from({ length: 100 }, (_, i) => i + 1)

it.each(Object.entries(practical))('%s gives distinct inputs and reserves highlighting for grading', (_, create) => {
  const questions = variants.map(create)
  expect(new Set(questions.map(test => test.context)).size).toBe(100)
  for (const [i, test] of questions.entries()) {
    expect(test.expected).not.toBe(questions[(i + 1) % questions.length].expected)
    expect(renderToStaticMarkup(test.diagram(false))).not.toMatch(/ev-answer|ev-trace|var\(--good\)/)
    const shown = renderToStaticMarkup(test.diagram(true))
    expect(shown).toContain('ev-answer')
    expect(shown).not.toMatch(/NaN|undefined|Infinity/)
  }
})

it('finds the earliest uninterrupted interval in each printed schedule', () => {
  const minutes = (time: string) => {
    const [hour, minute] = time.split(':').map(Number)
    return hour * 60 + minute
  }
  for (const n of variants) {
    const { question, context, expected } = practical.scheduling(n)
    const start = Number(context.match(/from (\d+) AM/)![1]) * 60
    const duration = Number(question.match(/(\d+)-minute/)![1])
    const busy = [...context.matchAll(/(\d+:\d+)–(\d+:\d+)/g)].map(([, a, b]) => [minutes(a), minutes(b)])
    expect(busy).toHaveLength(3)
    expect(busy.every(([a, b]) => start <= a && a < b && b <= start + 180)).toBe(true)
    const first = Array.from({ length: 181 - duration }, (_, i) => start + i)
      .find(t => busy.every(([a, b]) => t + duration <= a || t >= b))
    expect(first).toBe(minutes(expected.replace(' AM', '')))
  }
})

it('applies the slice and operation from each Python expression', () => {
  for (const n of variants) {
    const { context, expected } = practical.code(n)
    const [, op, values, slice] = context.match(/^print\((sum|min|max)\(\[([\d, ]+)\]\[([:\d-]+)\]\)\)$/)!
    const [start, end, stride] = slice.split(':')
    const picked = values.split(', ').map(Number).slice(Number(start), end ? Number(end) : undefined)
      .filter((_, j) => j % Number(stride || 1) === 0)
    const result = op === 'sum' ? picked.reduce((a, b) => a + b) : Math[op as 'min' | 'max'](...picked)
    expect(String(result)).toBe(expected)
  }
})

it('offers three distinct tools with the correct choice in a variety of positions', () => {
  const positions = new Set<number>()
  for (const n of variants) {
    const { context, expected } = practical.tool(n)
    const options = context.split('from ').at(-1)!.slice(0, -1).split(', ')
    expect(new Set(options).size).toBe(3)
    expect(options).toContain(expected)
    positions.add(options.indexOf(expected))
  }
  expect(positions).toEqual(new Set([0, 1, 2]))
})

it('keeps each order singular and uses the final numeric quantity', () => {
  const words = 'zero one two three four five six seven eight nine ten eleven'.split(' ')
  for (const n of variants) {
    const { context, expected } = practical.format(n)
    const order = context.split('.')[0]
    const { item, qty } = JSON.parse(expected)
    const quantity = order.match(/\d+/g)?.at(-1)
    expect(order).toContain(item + 's')
    expect(qty).toBe(quantity ? Number(quantity) : words.findIndex(word => order.includes(' ' + word + ' ')))
  }
})
