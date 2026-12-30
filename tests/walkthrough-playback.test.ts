import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWalkthrough } from '../src/landings/walkthrough/playback'

function setup(reduced = false) {
  const media = Object.assign(new EventTarget(), { matches: reduced })
  const page = Object.assign(new EventTarget(), { hidden: false })
  vi.stubGlobal('matchMedia', () => media)
  vi.stubGlobal('document', page)
  const show = vi.fn()
  const clock = createWalkthrough(show)
  const stop = clock.connect()
  return {
    ...clock.controls, stop, suspend: clock.suspend,
    current: () => show.mock.lastCall![0],
    hide(hidden: boolean) {
      page.hidden = hidden
      page.dispatchEvent(new Event('visibilitychange'))
    },
    reduce(matches: boolean) {
      media.matches = matches
      media.dispatchEvent(new Event('change'))
    },
  }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('question walkthrough playback', () => {
  it('gives each question a prompt, two steps and an answer before looping', () => {
    const player = setup()
    for (let index = 0; index < 4; index++) {
      for (const [step, duration] of [2400, 1500, 1500, 3000].entries()) {
        expect(player.current()).toMatchObject({ index, step, duration, playing: true })
        expect(vi.getTimerCount()).toBe(1)
        vi.advanceTimersByTime(duration)
      }
    }
    expect(player.current()).toMatchObject({ index: 0, step: 0 })
    player.stop()
    player.hide(true)
    player.hide(false)
    player.reduce(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves remaining time through a pause, a modal and a hidden tab', () => {
    const player = setup()
    vi.advanceTimersByTime(1200)
    player.toggle()
    vi.advanceTimersByTime(5000)
    player.toggle()
    vi.advanceTimersByTime(600)
    player.suspend(true)
    player.hide(true)
    player.suspend(false)
    expect(player.current().playing).toBe(false)
    vi.advanceTimersByTime(6000)
    player.hide(false)
    vi.advanceTimersByTime(599)
    expect(player.current()).toMatchObject({ step: 0, playing: true })
    vi.advanceTimersByTime(1)
    expect(player.current().step).toBe(1)
  })

  it('starts still with reduced motion and respects manual play and pause', () => {
    const player = setup(true)
    expect(vi.getTimerCount()).toBe(0)
    player.toggle()
    vi.advanceTimersByTime(2400)
    expect(player.current()).toMatchObject({ step: 1, playing: true })
    player.reduce(false)
    player.reduce(true)
    expect(player.current().playing).toBe(false)
    player.reduce(false)
    player.toggle()
    player.suspend(true)
    player.suspend(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('moves by category and restarts a chosen step without changing play intent', () => {
    const player = setup()
    player.toggle()
    player.previous()
    expect(player.current().index).toBe(3)
    player.next()
    expect(player.current().index).toBe(0)
    player.choose(2)
    player.seek(3)
    expect(player.current()).toMatchObject({ index: 2, step: 3, playing: false })
    expect(vi.getTimerCount()).toBe(0)
    player.toggle()
    vi.advanceTimersByTime(2900)
    const key = player.current().key
    player.seek(3)
    expect(player.current().key).not.toBe(key)
    vi.advanceTimersByTime(2999)
    expect(player.current().step).toBe(3)
    vi.advanceTimersByTime(1)
    expect(player.current()).toMatchObject({ index: 3, step: 0, playing: true })
  })
})
