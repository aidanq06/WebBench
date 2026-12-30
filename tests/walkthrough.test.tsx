import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { questionKey } from '../src/bench/bank'
import { grade, groups, tests } from '../src/bench/suite'
import { models } from '../src/inference'
import { layouts } from '../src/landings'
import { DemoPicker } from '../src/landings/selection/SelectionPicker'
import { examples } from '../src/landings/walkthrough/examples'
import { QuestionDiagram } from '../src/landings/walkthrough/QuestionDiagram'
import { demoKeys, resolveDemo, stepDemo, type Demo } from '../src/landings/walkthrough/studies'

const Studio = layouts['studio-dial'].Component
const noop = () => {}
function preview(demo?: Demo) {
  return renderToStaticMarkup(<Studio demo={demo} selection={tests.slice(1)} model={models[2]}
    selectModel={noop} selectTests={noop} openTests={noop} openModels={noop} run={noop} sample={noop} duration="48s" />)
}

describe('worked examples', () => {
  it('follows the four categories in order and pins the variants that match the artwork', () => {
    expect(examples.map(({ test }) => test.group)).toEqual(groups)
    expect(examples.map(({ test }) => [questionKey(test), test.expected])).toEqual([
      ['spatial-9', 'D3'], ['extraction-12', 'CQ-186'], ['arithmetic-5', '$17'], ['scheduling-12', '10:30 AM'],
    ])
    expect(examples[0].test.context).toContain('1 square right, then 2 squares down, then 2 squares right')
    expect(examples[1].test.context).toContain('NN-832, order ID VP-959, tracking ID CQ-186, depot code KR-313')
    expect(examples[2].test.context).toContain('3 candles at $6 each. One $1 coupon')
    expect(examples[3].test.context).toContain('Leo is busy 9:00–10:00 and 11:15–12:00. Kai is busy 10:15–10:30.')
  })

  it.each(examples)('illustrates all four steps of $test.name and ends on the accepted answer', ({ test, captions }) => {
    const frames = captions.map((_, step) => renderToStaticMarkup(<QuestionDiagram test={test} step={step} />))
    expect(new Set(frames).size).toBe(4)
    for (const frame of frames) expect(frame).toContain('class="question-diagram"')
    expect(frames[3]).toContain('var(--good)')
    expect(grade(test, captions[3]).correct).toBe(true)
  })
})

describe('question demo previews', () => {
  it('keeps the original Studio for regular visits and unknown links', () => {
    for (const invalid of [null, 'constructor', '__proto__', 'unknown']) {
      expect(resolveDemo(invalid)).toBeUndefined()
    }
    expect(preview()).not.toContain('Example playback')
    expect(preview()).toContain('Run benchmark')
  })

  it.each(demoKeys)('lets people preview all groups independently of their chosen tests in %s', key => {
    expect(resolveDemo(key)).toBe(key)
    expect(stepDemo(stepDemo(key, 1), -1)).toBe(key)
    const html = preview(key)
    expect(html.match(/data-art="fold"/g)).toHaveLength(groups.length)
    for (const group of groups) expect(html).toContain('Preview ' + group + ',')
    expect(html).toContain('data-gesture="Reasoning"')
    expect(html).toContain(examples[0].test.question)
    expect(html).toContain('Show answer')
    expect(html).toContain('Play examples')
    expect(html).toContain('Llama 3.2 1B')
    expect(html).toContain('Edit tests, 11 tests selected')
    expect(html).toContain('Run 11 tests')
    expect(html).toContain('≈ 48s')
  })

  it('keeps the horizontal model dial below the Notebook examples', () => {
    const notebook = preview('notebook')
    expect(notebook).toContain('data-horizontal="true"')
    expect(notebook).toContain('aria-label="Local models"')
    expect(notebook).toContain('aria-label="Previous model"')
    expect(notebook).toContain('aria-label="Next model"')
    expect(notebook.match(/type="radio"/g)).toHaveLength(models.length)
    expect(notebook.indexOf('demo-notes')).toBeLessThan(notebook.indexOf('studio-dial'))
    expect(notebook.indexOf('studio-dial')).toBeLessThan(notebook.indexOf('Edit tests'))
    expect(preview('ribbon')).not.toContain('data-horizontal="true"')
    expect(preview()).not.toContain('data-horizontal="true"')
  })

  it('cycles between all designs from one menu with a way to exit', () => {
    const html = renderToStaticMarkup(<DemoPicker demo="studio" select={noop} />)
    expect(html.match(/class="option"/g)).toHaveLength(demoKeys.length)
    expect(html).toContain('Choose demo design, Studio, 1 of ' + demoKeys.length)
    expect(html).toContain('Exit question demo preview')
    expect(stepDemo('studio', -1)).toBe('outline')
    expect(stepDemo('outline', 1)).toBe('studio')
  })
})
