import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlayback } from '../src/bench/playback'

const reply = 'I move up two squares, then right one square.\nAnswer: C1'

function setup() {
  const frames: string[] = []
  const done = vi.fn()
  const playback = createPlayback(text => frames.push(text), done)
  return { playback, frames, done }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('response playback', () => {
  it('types a complete reply delivered in one burst and holds the last frame before grading', () => {
    const { playback, frames, done } = setup()
    playback.finish(reply)
    vi.advanceTimersByTime(800)
    expect(frames.at(-1)?.length).toBeGreaterThan(0)
    expect(frames.at(-1)?.length).toBeLessThan(reply.length)
    for (let i = 0; i < 250 && frames.at(-1) !== reply; i++) vi.advanceTimersToNextTimer()
    expect(frames.at(-1)).toBe(reply)
    vi.advanceTimersByTime(100)
    expect(done).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(done).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shows only the available text and continues from the same prefix after a gap', () => {
    const { playback, frames, done } = setup()
    playback.push('I move')
    vi.advanceTimersByTime(2000)
    expect(frames.at(-1)).toBe('I move')
    expect(done).not.toHaveBeenCalled()
    playback.push('I move up')
    playback.push('I move up two squares')
    playback.finish(reply)
    vi.runAllTimers()
    expect(frames.every((text, i) => reply.startsWith(text) && text.startsWith(frames[i - 1] ?? ''))).toBe(true)
    expect(frames.at(-1)).toBe(reply)
    expect(done).toHaveBeenCalledOnce()
  })

  it('buffers incoming updates and completion while paused', () => {
    const { playback, frames, done } = setup()
    playback.push('I move')
    vi.advanceTimersByTime(2000)
    playback.pause(true)
    playback.push('I move up')
    playback.finish(reply)
    vi.advanceTimersByTime(10000)
    expect(frames.at(-1)).toBe('I move')
    expect(done).not.toHaveBeenCalled()
    playback.pause(false)
    vi.runAllTimers()
    expect(frames.at(-1)).toBe(reply)
    expect(done).toHaveBeenCalledOnce()
  })

  it('can catch up to a still-generating model without grading its partial reply', () => {
    const { playback, frames, done } = setup()
    playback.push('I move')
    playback.reveal()
    expect(frames.at(-1)).toBe('I move')
    playback.push('I move up')
    expect(frames.at(-1)).toBe('I move up')
    expect(done).not.toHaveBeenCalled()
    playback.finish(reply)
    expect(frames.at(-1)).toBe(reply)
    expect(done).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('can reveal an already generated reply immediately and finish only once', () => {
    const { playback, frames, done } = setup()
    playback.finish(reply)
    playback.reveal()
    expect(frames.at(-1)).toBe(reply)
    expect(done).toHaveBeenCalledOnce()
    playback.reveal()
    playback.finish(reply)
    playback.stop()
    expect(vi.getTimerCount()).toBe(0)
    expect(done).toHaveBeenCalledOnce()
  })

  it('cancels pending text and ignores late updates when a run ends', () => {
    const { playback, frames, done } = setup()
    playback.push(reply)
    vi.advanceTimersByTime(800)
    playback.stop()
    const shown = frames.length
    playback.finish(reply)
    playback.reveal()
    expect(vi.getTimerCount()).toBe(0)
    expect(frames).toHaveLength(shown)
    expect(done).not.toHaveBeenCalled()
  })
})
