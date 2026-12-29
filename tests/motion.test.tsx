import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { tests } from '../src/bench/suite'
import { defaultModel } from '../src/components/ModelName'
import { layouts } from '../src/landings'
import { motionKeys, resolveMotion, stepMotion } from '../src/landings/motion/studies'

const noop = () => {}
const Dial = layouts['studio-dial'].Component
const props = {
  model: defaultModel, selection: tests, selectModel: noop, selectTests: noop, openModels: noop,
  openTests: noop, run: noop, sample: noop,
}

describe('Fold motion studies', () => {
  it('supports direct links and wraps in both directions', () => {
    expect(resolveMotion('__proto__')).toBeUndefined()
    expect(resolveMotion('constructor')).toBeUndefined()
    expect(resolveMotion(null)).toBeUndefined()
    expect(stepMotion(motionKeys[0], -1)).toBe(motionKeys.at(-1))
    expect(stepMotion(motionKeys.at(-1)!, 1)).toBe(motionKeys[0])
    for (const key of motionKeys) {
      expect(resolveMotion(key)).toBe(key)
      expect(stepMotion(stepMotion(key, 1), -1)).toBe(key)
    }
  })

  it.each(motionKeys)('keeps the selected model and test targets intact for %s', motion => {
    const html = renderToStaticMarkup(<Dial {...props} motion={motion} motionPaused />)
    expect(html).toContain('data-motion="' + motion + '" data-paused="true"')
    expect(html.match(/data-art="fold"/g)).toHaveLength(4)
    expect(html).toContain('Choose benchmarks, 12 tests selected')
    expect(html).toContain('Qwen3 0.6B, 352 MB download, Recommended')
    expect(html.includes('class="divider-art"')).toBe(['iris', 'orbit', 'sand', 'fan'].includes(motion))
  })
})
