import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { question } from '../src/bench/bank'
import { estimateTime } from '../src/bench/estimate'
import { tests } from '../src/bench/suite'
import QuestionBank from '../src/components/QuestionBank'
import { models } from '../src/inference'

const noop = () => {}

it('opens the planned question for practice with the solution hidden', () => {
  const model = models[0]
  const item = question(tests[4], 37)
  const duration = estimateTime(model, [item])
  const html = renderToStaticMarkup(<QuestionBank questions={[item]} model={model} duration={duration}
    pick={noop} remove={noop} openTests={noop} openModels={noop} shuffle={noop} run={noop} />)
  expect(html).toContain('1,200 questions')
  expect(html).toContain('Run 1 test')
  expect(html).toContain('≈ ' + duration)
  expect(html).toContain(item.question)
  expect(html).toContain('#037')
  expect(html).toContain('type="range"')
  expect(html).toContain('max="100"')
  expect(html).toContain('Keep at least one test')
  expect(html).toContain('Reveal answer')
  expect(html).not.toContain('ev-answer')
  expect(html).not.toContain(item.proof)
  for (const skill of tests) expect(html).toContain(skill.name)
})
