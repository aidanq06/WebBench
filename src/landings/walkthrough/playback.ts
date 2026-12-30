import { useEffect, useState } from 'react'
import { groups } from '../../bench/suite'

const durations = [2400, 1500, 1500, 3000]
const initial = { index: 0, step: 0, duration: durations[0], key: 0, playing: false }

export function createWalkthrough(show: (frame: typeof initial) => void) {
  let frame = initial
  let media: MediaQueryList | undefined
  let manual: boolean | undefined
  let suspended = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let remaining = frame.duration
  let due = 0

  function pause() {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    remaining = Math.max(0, due - performance.now())
  }

  function sync() {
    if (!media) return
    const playing = !suspended && !document.hidden && (manual ?? !media.matches)
    if (!playing) pause()
    else if (timer === undefined) {
      due = performance.now() + remaining
      timer = setTimeout(() => {
        if (frame.step + 1 < durations.length) seek(frame.step + 1)
        else next()
      }, remaining)
    }
    frame = { ...frame, playing }
    show(frame)
  }

  function move(index: number, step: number) {
    pause()
    remaining = durations[step]
    frame = { ...frame, index, step, duration: remaining, key: frame.key + 1 }
    sync()
  }

  const choose = (index: number) => { if (groups[index]) move(index, 0) }
  const seek = (step: number) => { if (durations[step]) move(frame.index, step) }
  const next = () => choose((frame.index + 1) % groups.length)
  const previous = () => choose((frame.index + groups.length - 1) % groups.length)

  function connect() {
    media = matchMedia('(prefers-reduced-motion: reduce)')
    function preferenceChanged() {
      // A new request for reduced motion stops playback. An explicit pause always sticks.
      if (media?.matches && manual) manual = undefined
      sync()
    }
    media.addEventListener('change', preferenceChanged)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      pause()
      media?.removeEventListener('change', preferenceChanged)
      document.removeEventListener('visibilitychange', sync)
      media = undefined
    }
  }

  function suspend(value: boolean) {
    suspended = value
    sync()
  }

  function toggle() {
    manual = !(manual ?? !media?.matches)
    sync()
  }

  return { connect, suspend, controls: { toggle, choose, next, previous, seek } }
}

export function useWalkthrough(suspended: boolean) {
  const [frame, show] = useState(initial)
  const [clock] = useState(() => createWalkthrough(show))
  useEffect(() => clock.suspend(suspended), [clock, suspended])
  useEffect(clock.connect, [clock])
  return { ...frame, ...clock.controls }
}
