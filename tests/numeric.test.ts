import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { numeric } from '../src/bench/variants/numeric'

const variants = Array.from({ length: 100 }, (_, i) => i + 1)

it.each(Object.entries(numeric))('%s has distinct inputs and reveals its diagram only after grading', (_, create) => {
  const questions = variants.map(create)
  expect(new Set(questions.map(test => test.context)).size).toBe(100)
  for (const [i, test] of questions.entries()) {
    expect(test.expected).not.toBe(questions[(i + 1) % questions.length].expected)
    expect(renderToStaticMarkup(test.diagram(false))).not.toMatch(/ev-answer|ev-trace|var\(--good\)/)
    const shown = renderToStaticMarkup(test.diagram(true))
    expect(shown).toMatch(/ev-answer|ev-trace/)
    expect(shown).not.toMatch(/NaN|undefined|Infinity/)
  }
})

it('keeps every route on the board and arrives at the graded square', () => {
  for (const n of variants) {
    const { context, expected } = numeric.spatial(n)
    const [, letter, row] = context.match(/Start at ([A-E])([1-5])/)!
    let x = 'ABCDE'.indexOf(letter), y = Number(row)
    for (const [, steps, direction] of context.matchAll(/(\d) squares? (up|down|left|right)/g)) {
      if (direction === 'left') x -= Number(steps)
      if (direction === 'right') x += Number(steps)
      if (direction === 'down') y += Number(steps)
      if (direction === 'up') y -= Number(steps)
      expect(x >= 0 && x < 5 && y >= 1 && y <= 5).toBe(true)
    }
    expect(expected).toBe('ABCDE'[x] + y)
  }
})

it('balances every receipt for discounts, delivery costs, change and equal shares', () => {
  for (const n of variants) {
    const { context, expected } = numeric.arithmetic(n)
    const [count, price, adjustment] = context.match(/\d+/g)!.map(Number)
    const paid = Number(expected.slice(1))
    expect(paid).toBeGreaterThan(0)
    expect(Number.isInteger(paid)).toBe(true)
    const subtotal = count * price
    if (context.includes('coupon')) expect(paid + adjustment).toBe(subtotal)
    else if (context.includes('Delivery')) expect(paid - adjustment).toBe(subtotal)
    else if (context.includes('cashier')) expect(paid + subtotal).toBe(adjustment)
    else expect(paid * adjustment).toBe(subtotal)
  }
})

it('selects the unique winning city for the requested measure of change', () => {
  for (const n of variants) {
    const { question, context, expected } = numeric.analysis(n)
    const rows = [...context.matchAll(/(\d+) to (\d+) in (\w+)/g)].map(([, base, end, city]) => {
      const delta = Math.abs(Number(end) - Number(base))
      return { city, value: question.includes('percentage') ? delta / Number(base) : delta }
    })
    const [first, second] = rows.sort((a, b) => b.value - a.value)
    expect(first.value).toBeGreaterThan(second.value)
    expect(expected).toBe(first.city)
  }
})

it('follows each stated rule through the missing final term', () => {
  for (const n of variants) {
    const { context, expected } = numeric.pattern(n)
    const [a, b, c, d, step] = context.match(/\d+/g)!.map(Number)
    const terms = [a, b, c, d, Number(expected)]
    const sum = context.includes('previous two')
    for (let i = sum ? 2 : 1; i < terms.length; i++) {
      const last = terms[i - 1]
      const base = context.includes('Double') ? last * 2 : last
      const delta = sum ? terms[i - 2] : /subtract/i.test(context) ? -step : step
      expect(terms[i]).toBe(base + delta)
    }
  }
})
