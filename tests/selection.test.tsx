import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { groups, tests, type TestCase } from '../src/bench/suite'
import { models } from '../src/inference'
import { layouts } from '../src/landings'
import { categoryFor, toggleTest } from '../src/landings/selection/choices'
import { resolveSelectionStudy, selectionKeys, stepSelectionStudy, type SelectionStudy } from '../src/landings/selection/studies'
import { SelectionPicker } from '../src/landings/selection/SelectionPicker'

const Studio = layouts['studio-dial'].Component
const noop = () => {}
function preview(selectionStudy?: SelectionStudy, selection: readonly TestCase[] = tests) {
  return renderToStaticMarkup(<Studio selectionStudy={selectionStudy} selection={selection} model={models[2]}
    selectModel={noop} selectTests={noop} openTests={noop} openModels={noop} run={noop} sample={noop} duration="48s" />)
}

describe('category selection', () => {
  it.each(groups)('removes just the three %s tests and restores them in benchmark order', group => {
    const current = categoryFor(group, tests)
    expect(current.checked).toBe(true)
    expect(current.next).toHaveLength(9)
    expect(current.next.every(item => item.group !== group)).toBe(true)
    const off = categoryFor(group, current.next)
    expect(off.checked).toBe(false)
    expect(off.next).toEqual(tests)
    expect(off.next.every((item, index) => item === tests[index])).toBe(true)
  })

  it('fills a partial category without changing a second custom category', () => {
    const first = toggleTest(tests[0], tests)
    const partial = toggleTest(tests[1], first)
    const category = categoryFor('Reasoning', partial)
    expect(category.checked).toBe('mixed')
    expect(category.count).toBe(2)
    expect(category.next).toEqual(toggleTest(tests[1], tests))
    expect(categoryFor('Quantitative', category.next).count).toBe(2)
  })

  it('guards the last full category and last individual test while allowing additions', () => {
    const { items } = categoryFor('Reasoning', tests)
    expect(categoryFor('Reasoning', items).locked).toBe(true)
    expect(categoryFor('Reasoning', [items[0]]).locked).toBe(false)
    expect(preview('checks', items)).toContain('Keep at least one test')
    const single = preview('checklist', [items[0]])
    expect(single).toContain('Run 1 test</span>')
    expect(single.match(/<input type="checkbox"[^>]*disabled/g)).toHaveLength(1)
    expect(single).toContain('Reasoning, 1 of 3 tests selected. Add 2 tests')
  })
})

describe('selection design previews', () => {
  it('ignores unknown links, cycles in both directions and leaves the original as the default', () => {
    for (const invalid of [null, 'constructor', '__proto__', 'unknown']) {
      expect(resolveSelectionStudy(invalid)).toBeUndefined()
    }
    expect(stepSelectionStudy('checks', -1)).toBe('original')
    expect(stepSelectionStudy('original', 1)).toBe('checks')
    expect(preview('original')).toBe(preview())
  })

  it.each(selectionKeys)('keeps the artwork, model, test count and launch controls in %s', key => {
    expect(resolveSelectionStudy(key)).toBe(key)
    expect(stepSelectionStudy(stepSelectionStudy(key, 1), -1)).toBe(key)
    const html = preview(key, tests.slice(1))
    expect(html.match(/data-art="fold"/g)).toHaveLength(4)
    expect(html).toContain('Llama 3.2 1B, 705 MB download')
    expect(html).toContain('11 tests selected')
    expect(html).toContain(key === 'original' ? 'Run benchmark' : 'Run 11 tests')
    expect(html).toContain('Try a sample without downloading')
    expect(html).toContain('≈ 48s')
  })

  it('offers the designs in one menu with a way to exit', () => {
    const html = renderToStaticMarkup(<SelectionPicker study="split" select={noop} />)
    expect(html.match(/class="option"/g)).toHaveLength(selectionKeys.length)
    expect(html).toContain('Choose selection design, Split, 2 of ' + selectionKeys.length)
    expect(html).toContain('Exit test selection preview')
  })

  it('offers separate category and detail controls only on Split', () => {
    const split = preview('split', tests.slice(1))
    expect(split).toContain('Reasoning, 2 of 3 tests selected. Add 1 test')
    expect(split).toContain('Edit Reasoning tests, 2 of 3 selected')
    expect(preview('details')).not.toContain('Remove 3 tests')
    expect(preview('checks')).not.toContain('Edit Reasoning tests')
  })

  it('lists the individual tests by name and keeps the focus view to one category', () => {
    const all = preview('checklist')
    const focus = preview('focus')
    for (const test of tests) {
      expect(all).toContain(test.name)
      expect(focus.includes(test.name)).toBe(test.group === 'Reasoning')
    }
  })
})
