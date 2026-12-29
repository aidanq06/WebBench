import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { grade, tests, type TestCase } from '../src/bench/suite'
import { language } from '../src/bench/variants/language'

const ids = Object.keys(language) as (keyof typeof language)[]
const variants = Array.from({ length: 100 }, (_, i) => i + 1)

it.each(ids)('generates 100 distinct graded %s variants with illustrated solutions', id => {
  const base = tests.find(test => test.id === id)!
  const questions = variants.map(n => language[id](n))
  expect(new Set(questions.map(q => q.context)).size).toBe(100)
  expect(new Set(questions.map(q => q.expected)).size).toBe(100)
  for (const item of questions) {
    const test: TestCase = { ...base, ...item }
    expect(grade(test, item.expected).correct).toBe(true)
    expect(grade(test, item.expected + ' or something else').correct).toBe(false)
    expect(renderToStaticMarkup(item.diagram(false))).not.toMatch(/ev-answer|ev-trace|var\(--good\)/)
    expect(renderToStaticMarkup(item.diagram(true))).toContain('ev-answer')
  }
})

it('links both comparisons into the requested order', () => {
  for (const n of variants) {
    const { context, expected } = language.ordering(n)
    const names = expected.split(', ')
    const edges = context.split('. ').slice(0, 2).map(clue => {
      const words = clue.split(' ')
      const a = names.indexOf(words[0])
      const b = names.indexOf(words.at(-1)!)
      const forward = /before|taller|older|scored more|read more|faster|left|spent less/.test(clue)
      return forward ? [a, b] : [b, a]
    })
    expect(edges.sort()).toEqual([[0, 1], [1, 2]])
  }
})

it('copies only the code of the requested field', () => {
  for (const n of variants) {
    const { context, question, expected } = language.extraction(n)
    const field = question.slice('What is the '.length, -1)
    expect(context).toContain(field + ' ' + expected)
  }
})

it('applies both letter filters without changing the source order', () => {
  for (const n of variants) {
    const { question, context, expected } = language.instructions(n)
    const [, length, rule, letter] = question.match(/(\d)-letter words (.+) “(.)”/)!
    const words = context.split('.')[0].slice('The list is '.length).split(', ')
    expect(new Set(words).size).toBe(5)
    const matches = words.filter(word => {
      if (word.length !== Number(length)) return false
      if (rule === 'start with') return word.startsWith(letter)
      if (rule === 'end with') return word.endsWith(letter)
      return word.includes(letter)
    })
    expect(matches).toHaveLength(2)
    expect(expected).toBe(matches.join(', '))
  }
})

it('uses the last revision of the requested field in a uniform timeline with competing updates', () => {
  const positions = new Set<number>()
  for (const n of variants) {
    const { context, question, expected, diagram } = language.memory(n)
    const field = question.slice('What is my current '.length, -1)
    const rows = [...context.matchAll(/My (\w+) is (\w+)\./g)]
    expect(rows).toHaveLength(4)
    expect(new Set(rows.map(row => row[1])).size).toBe(2)
    expect(new Set(rows.map(row => row[2])).size).toBe(4)
    const updates = rows.filter(entry => entry[1] === field)
    expect(updates).toHaveLength(2)
    expect(updates[1][2]).toBe(expected)
    positions.add(rows.indexOf(updates[1]))
    expect(renderToStaticMarkup(diagram(false))).not.toContain('New ')
  }
  expect(positions).toEqual(new Set([1, 2, 3]))
})
