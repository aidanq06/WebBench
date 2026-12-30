import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { question } from '../src/bench/bank'
import { groups, tests } from '../src/bench/suite'
import { models } from '../src/inference'
import { defaultModel, ModelChoice, sizeText } from '../src/components/ModelName'
import { useSubtitles } from '../src/landings/subtitles'
import { SubtitlePreview } from '../src/landings/ProofHeading'
import { defaultLayout, layouts, resolveLayout, studioSelectors } from '../src/landings'
import type { LandingProps } from '../src/landings/controls'
import { swipeStep } from '../src/landings/studio/swipe'

const noop = () => {}
const props: LandingProps = {
  model: models[2], selection: [tests[4]], selectModel: noop, selectTests: noop,
  openModels: noop, openTests: noop, run: noop, sample: noop, duration: '11s',
}

describe('home layouts', () => {
  it('opens Notebook by default and honors explicit layout choices', () => {
    expect(resolveLayout(null, null)).toBe('notebook')
    expect(resolveLayout('studio-dial', 'notebook')).toBe('studio-dial')
    expect(resolveLayout('proof-studio', 'studio-dial')).toBe('proof-studio')
    expect(resolveLayout(null, 'gallery')).toBe('gallery')
    expect(resolveLayout('proof-preview', 'proof-studio')).toBe('proof-preview')
    expect(resolveLayout('proof', 'gallery')).toBe('proof')
    expect(resolveLayout('removed', 'sentence')).toBe('sentence')
    expect(resolveLayout('constructor', '__proto__')).toBe(defaultLayout)
  })

  it('uses the Notebook walkthrough from Proof Studio as the default layout', () => {
    const Default = layouts[defaultLayout].Component
    const Studio = layouts['studio-dial'].Component
    expect(renderToStaticMarkup(<Default {...props} />)).toBe(renderToStaticMarkup(<Studio {...props} demo="notebook" />))
  })

  it.each(Object.entries(layouts))('offers the same setup and actions in %s', (key, { Component }) => {
    const html = renderToStaticMarkup(<Component {...props} />)
    const notebook = key === 'notebook'
    expect(html).toContain(notebook ? 'Edit tests, 1 test selected' : 'Choose benchmarks, 1 test selected')
    expect(html).toContain(notebook ? 'Run 1 test' : 'Run benchmark')
    expect(html).toContain('≈ 11s')
    expect(html).toContain(notebook ? 'Try a sample run' : 'Try a sample without downloading')
    expect(html).toContain(props.model.name)
    expect(html).not.toContain(tests[4].expected)
    if (html.includes('What should we test?')) {
      expect(html).toContain('</h1><p class="proof-subtitle">The model runs entirely on your device.</p>')
      expect(html).not.toContain('Subtitle preview')
    }
  })

  it('previews a specific subtitle by link and falls back to the default for invalid choices', () => {
    const Landing = layouts[defaultLayout].Component
    function Preview() {
      const subtitles = useSubtitles()
      return <SubtitlePreview value={subtitles.preview}><Landing {...props} /></SubtitlePreview>
    }
    const render = (search: string, enabled = true) => {
      vi.stubGlobal('window', { location: { search } })
      return renderToStaticMarkup(enabled ? <Preview /> : <Landing {...props} />)
    }
    try {
      expect(render('?line=2', false)).toBe(render(''))
      const preview = render('?line=2')
      expect(preview).toContain('Your browser runs the model and grades each answer.')
      expect(preview).toContain('Next line')
      expect(preview).toContain('Run 1 test')
      for (const invalid of ['0', '1.5', '99', 'hello']) {
        expect(render('?line=' + invalid)).toBe(render(''))
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it.each(Object.entries(studioSelectors))('opens %s with the chosen model and skills', (key, { Component }) => {
    expect(resolveLayout(key, 'gallery')).toBe(key)
    for (const model of models) {
      const html = renderToStaticMarkup(<Component {...props} model={model} />)
      expect(html).toContain('What should we test?')
      expect(html).toContain('aria-pressed="mixed"')
      expect(html).toContain(sizeText(model.downloadMB))
      const selected = html.match(/<input[^>]*checked=""[^>]*>/g)
      if (selected) {
        expect(selected).toEqual([expect.stringContaining(model.id)])
      } else {
        expect(html).toContain(`Choose model, ${model.name} ${model.size}`)
      }
    }
  })

  it.each(['studio-quiet', 'studio-families', 'studio-dial'] as const)('labels all models and recommends only the smallest Qwen in %s', key => {
    const Landing = layouts[key].Component
    const html = renderToStaticMarkup(<Landing {...props} />)
    const options = html.match(/<input type="radio"[^>]*>/g) ?? []
    expect(options).toHaveLength(models.length)
    expect(options.filter(option => option.includes('Recommended'))).toEqual([expect.stringContaining(defaultModel.id)])
    for (const model of models) {
      expect(options).toContainEqual(expect.stringContaining(`${model.name} ${model.size}, ${sizeText(model.downloadMB)} download`))
    }
  })

  it('moves the phone dial left and right without treating page scrolls as swipes', () => {
    expect(swipeStep(-65, 5, true)).toBe(1)
    expect(swipeStep(85, -10, true)).toBe(-1)
    expect(swipeStep(28, 60, true)).toBe(0)
    expect(swipeStep(30, -30, true)).toBe(0)
    expect(swipeStep(-12, 1, true)).toBe(0)
  })

  it('keeps vertical touch navigation on wider screens', () => {
    expect(swipeStep(10, -50, false)).toBe(1)
    expect(swipeStep(5, 60, false)).toBe(-1)
    expect(swipeStep(-70, 25, false)).toBe(0)
  })

  it.each(['studio-focus', 'studio-dial'] as const)('keeps the badge with the current model in %s', key => {
    const Landing = layouts[key].Component
    for (const model of models) {
      const html = renderToStaticMarkup(<Landing {...props} model={model} />)
      expect(html.includes('class="recommended"')).toBe(model === defaultModel)
      expect(html).toContain('Previous model')
      expect(html).toContain('Next model')
    }
  })

  it.each(['proof', 'proof-list', 'proof-preview', 'proof-studio'] as const)('distinguishes partial and empty groups in %s', key => {
    const Proof = layouts[key].Component
    const html = renderToStaticMarkup(<Proof {...props} />)
    expect(html.match(/aria-pressed="mixed"/g)).toHaveLength(1)
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(3)
  })

  it.each(['proof', 'proof-list', 'proof-preview', 'proof-studio', ...Object.keys(studioSelectors)] as const)(
    'changes all four drawings without changing the selected tests in %s', key => {
      const Proof = layouts[key as keyof typeof layouts].Component
      const html = renderToStaticMarkup(<Proof {...props} art="fold" />)
      expect(html.match(/data-art="fold"/g)).toHaveLength(groups.length)
      expect(html.match(/aria-pressed="mixed"/g)).toHaveLength(1)
      expect(html).toContain('Choose benchmarks, 1 test selected')
    },
  )

  it('shows each test in Proof List and protects the last selected one', () => {
    const List = layouts['proof-list'].Component
    const html = renderToStaticMarkup(<List {...props} />)
    const boxes = html.match(/<input type="checkbox"[^>]*>/g) ?? []
    expect(boxes).toHaveLength(tests.length)
    for (const test of tests) expect(html).toContain(test.name)
    expect(boxes.filter(box => box.includes('disabled'))).toEqual([expect.stringContaining('checked')])
  })

  it('previews the selected question without grading in Proof Preview', () => {
    const Preview = layouts['proof-preview'].Component
    const html = renderToStaticMarkup(<Preview {...props} />)
    expect(html).toContain(tests[4].question)
    expect(html).not.toContain(tests[0].question)
    expect(html).toContain('evidence-art')
    expect(html).not.toContain('ev-answer')
    expect(html.match(/<button[^>]*aria-label="(Previous|Next) question"[^>]*disabled/g)).toHaveLength(2)
  })

  it('previews the chosen variant when the test has been customized', () => {
    const Preview = layouts['proof-preview'].Component
    const planned = question(tests[4], 1)
    const html = renderToStaticMarkup(<Preview {...props} questions={[planned]} />)
    expect(html).toContain(planned.question)
    expect(html).not.toContain(tests[4].question)
    expect(html).not.toContain(planned.proof)
  })

  it.each(['gallery', 'atlas', 'deck', 'proof-studio', 'studio-quiet', 'studio-families'] as const)('highlights the selected model in %s', key => {
    const Landing = layouts[key].Component
    const html = renderToStaticMarkup(<Landing {...props} />)
    expect(html.match(/type="radio"/g)).toHaveLength(models.length)
    expect(html.match(/<input[^>]*checked=""[^>]*>/g)).toEqual([expect.stringContaining(props.model.id)])
    expect(html.match(/class="recommended"/g)).toHaveLength(1)
  })

  it('recommends only Qwen3 0.6B regardless of which model is active', () => {
    expect(defaultModel.id).toBe('Qwen3-0.6B-q4f32_1-MLC')
    for (const model of models) {
      const html = renderToStaticMarkup(<ModelChoice model={model} />)
      expect(html.includes('Recommended')).toBe(model === defaultModel)
    }
  })

  it('offers the first model after the last stamp in Letter', () => {
    const Letter = layouts.letter.Component
    const html = renderToStaticMarkup(<Letter {...props} model={models[models.length - 1]} />)
    expect(html).toContain(`Next model, ${models[0].name} ${models[0].size}`)
  })

  it('prevents deselecting the only remaining test in Composer', () => {
    const Composer = layouts.composer.Component
    const html = renderToStaticMarkup(<Composer {...props} />)
    expect(html.match(/<button[^>]*aria-disabled="true"[^>]*>/g)).toEqual([expect.stringContaining(tests[4].name)])
  })

  it('recognizes a quick check built with the first question from each group', () => {
    const Composer = layouts.composer.Component
    const selection = groups.map(group => tests.find(test => test.group === group)!)
    const html = renderToStaticMarkup(<Composer {...props} selection={selection} />)
    const active = html.match(/<button[^>]*aria-pressed="true".*?<\/button>/g)
    expect(active).toHaveLength(groups.length + 1)
    expect(active).toContainEqual(expect.stringContaining('Quick check'))
  })
})
