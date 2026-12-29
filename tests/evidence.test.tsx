import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { tests } from '../src/bench/suite'
import { Evidence } from '../src/components/Evidence'

it.each(tests)('$name separates the question diagram from its solution', test => {
  const before = renderToStaticMarkup(<Evidence test={test} revealed={false} />)
  const after = renderToStaticMarkup(<Evidence test={test} revealed />)
  expect(before).toContain('role="img"')
  expect(before).toContain('<text')
  expect(before).not.toMatch(/ev-answer|ev-trace|reference answer|var\(--good\)/)
  expect(after).toMatch(/ev-answer|ev-trace/)
  expect(after).toContain(test.proof)
  expect(after).not.toMatch(/NaN|undefined/)
})

it('uses the shared free time even when the walkthrough proposes an overlapping meeting', () => {
  const meeting = tests.find(test => test.id === 'scheduling')!
  const result = renderToStaticMarkup(<Evidence test={meeting} revealed />)
  expect(result).toContain('>10:45 AM</text>')
  expect(result).not.toContain('10:30 AM')
})
