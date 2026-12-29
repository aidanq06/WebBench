import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { groups, tests } from '../src/bench/suite'
import { defaultModel } from '../src/components/ModelName'
import { layouts } from '../src/landings'
import { createSequence, gestureClock } from '../src/landings/motion/sequence'
import { motionKeys, resolveMotion, stepMotion } from '../src/landings/motion/studies'

const noop = () => {}
const Dial = layouts['studio-dial'].Component
const props = {
  model: defaultModel, selection: tests, selectModel: noop, selectTests: noop, openModels: noop,
  openTests: noop, run: noop, sample: noop,
}

describe('Fold motion studies', () => {
  it('shuffles the Fold drawings by default and leaves other artwork alone', () => {
    const home = renderToStaticMarkup(<Dial {...props} />)
    expect(home).toContain('data-motion="shuffle"')
    expect(home).not.toContain('class="divider-art"')
    expect(renderToStaticMarkup(<Dial {...props} art="original" />)).not.toContain('data-motion=')
  })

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

describe('Fold shuffle', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('can start anywhere and plays each icon once per round without adjacent repeats', () => {
    for (const [index, group] of groups.entries()) {
      expect(createSequence(groups, () => index / groups.length)()).toBe(group)
    }
    // Alternate ends so the first draw would repeat the previous round's last icon.
    let roll = 0
    const next = createSequence(groups, () => roll)
    let last
    for (let round = 0; round < 8; round++) {
      roll = round % 2 ? .999 : 0
      const order = groups.map(() => next())
      expect(order[0]).not.toBe(last)
      expect(new Set(order)).toEqual(new Set(groups))
      last = order.at(-1)
    }
  })

  it('uses only eligible icons, including when a single category remains', () => {
    const pair = createSequence(['Language', 'Practical'], () => 0)
    expect([pair(), pair(), pair(), pair()]).toEqual(['Language', 'Practical', 'Language', 'Practical'])
    const solo = createSequence(['Reasoning'])
    expect([solo(), solo()]).toEqual(['Reasoning', 'Reasoning'])
  })

  it('stays still with reduced motion or a hidden tab and removes its listeners on exit', () => {
    vi.useFakeTimers()
    const media = Object.assign(new EventTarget(), { matches: true })
    const page = Object.assign(new EventTarget(), { hidden: false })
    vi.stubGlobal('matchMedia', () => media)
    vi.stubGlobal('document', page)
    const show = vi.fn()
    const stop = gestureClock(['Language'], show).playWhenVisible()
    expect(vi.getTimerCount()).toBe(0)
    media.matches = false
    media.dispatchEvent(new Event('change'))
    vi.advanceTimersByTime(650)
    expect(show).toHaveBeenLastCalledWith('Language')
    page.hidden = true
    page.dispatchEvent(new Event('visibilitychange'))
    expect(show).toHaveBeenLastCalledWith(undefined)
    expect(vi.getTimerCount()).toBe(0)
    page.hidden = false
    page.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(650)
    expect(show).toHaveBeenLastCalledWith('Language')
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(show).toHaveBeenLastCalledWith(undefined)
    expect(vi.getTimerCount()).toBe(0)
    stop()
    media.matches = false
    page.dispatchEvent(new Event('visibilitychange'))
    media.dispatchEvent(new Event('change'))
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves the time left on pause and leaves a quiet gap between gestures', () => {
    vi.useFakeTimers()
    const show = vi.fn()
    const clock = gestureClock(['Quantitative'], show)
    clock.resume()
    clock.resume()
    vi.advanceTimersByTime(300)
    clock.pause()
    vi.advanceTimersByTime(5000)
    expect(show).not.toHaveBeenCalled()
    clock.resume()
    vi.advanceTimersByTime(350)
    expect(show.mock.calls).toEqual([['Quantitative']])
    vi.advanceTimersByTime(1000)
    clock.pause()
    vi.advanceTimersByTime(5000)
    clock.resume()
    vi.advanceTimersByTime(849)
    expect(show).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(show).toHaveBeenLastCalledWith(undefined)
    vi.advanceTimersByTime(1249)
    expect(show).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(1301)
    expect(show.mock.calls).toEqual([['Quantitative'], [undefined], ['Quantitative']])
    clock.pause()
    expect(vi.getTimerCount()).toBe(0)
  })
})
