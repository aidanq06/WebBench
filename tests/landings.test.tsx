import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { tests } from '../src/bench/suite'
import { models } from '../src/inference'
import { defaultLayout, layouts, resolveLayout, showLayoutMenu } from '../src/landings'
import type { LandingProps } from '../src/landings/controls'

const noop = () => {}
const props: LandingProps = {
  model: models[2], selection: [tests[4]], selectModel: noop, selectTests: noop,
  openModels: noop, openTests: noop, run: noop, sample: noop,
}

describe('home layouts', () => {
  it('prioritizes linked layouts and ignores unregistered or removed keys', () => {
    expect(resolveLayout(null, null)).toBe(defaultLayout)
    expect(resolveLayout('proof', 'gallery')).toBe('proof')
    expect(resolveLayout('removed', 'sentence')).toBe(showLayoutMenu ? 'sentence' : defaultLayout)
    expect(resolveLayout('constructor', '__proto__')).toBe(defaultLayout)
  })

  it.each(Object.entries(layouts))('offers the same setup and actions in %s', (_, { Component }) => {
    const html = renderToStaticMarkup(<Component {...props} />)
    expect(html).toContain('Choose benchmarks, 1 test selected')
    expect(html).toContain('Run benchmark')
    expect(html).toContain('Try a sample without downloading')
    expect(html).toContain(props.model.name)
    expect(html).not.toContain(tests[4].expected)
  })

  it('distinguishes partial group selections from empty groups', () => {
    const Proof = layouts.proof.Component
    const html = renderToStaticMarkup(<Proof {...props} />)
    expect(html.match(/aria-pressed="mixed"/g)).toHaveLength(1)
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(3)
  })

  it('highlights the selected sculpture in Gallery', () => {
    const Gallery = layouts.gallery.Component
    const html = renderToStaticMarkup(<Gallery {...props} />)
    expect(html.match(/type="radio"/g)).toHaveLength(models.length)
    expect(html.match(/<input[^>]*checked=""[^>]*>/g)).toEqual([expect.stringContaining(props.model.id)])
  })

  it('offers the first model after the last stamp in Letter', () => {
    const Letter = layouts.letter.Component
    const html = renderToStaticMarkup(<Letter {...props} model={models[models.length - 1]} />)
    expect(html).toContain(`Next model, ${models[0].name} ${models[0].size}`)
  })
})
