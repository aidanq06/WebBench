import { useEffect, useMemo, useState } from 'react'
import { groups, type TestCase } from '../../bench/suite'
import type { Motion } from './studies'

type Group = TestCase['group']
const initialDelay = 650

// Draw without replacement. At the start of a round, exclude the last icon
// from the first draw only, so every selected icon gets a turn.
export function createSequence(eligible: readonly Group[], random = Math.random) {
  let remaining: Group[] = []
  let previous: Group | undefined
  return () => {
    if (!remaining.length) remaining = [...eligible]
    const choices = remaining.length > 1 ? remaining.filter(item => item !== previous) : remaining
    const next = choices[Math.floor(random() * choices.length)]
    remaining = remaining.filter(item => item !== next)
    previous = next
    return next
  }
}

export function gestureClock(eligible: readonly Group[], show: (group?: Group) => void) {
  const next = createSequence(eligible)
  let active: Group | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let due = 0
  let remaining = initialDelay

  function resume() {
    if (timer !== undefined || !eligible.length) return
    due = performance.now() + remaining
    timer = setTimeout(() => {
      timer = undefined
      active = active ? undefined : next()
      show(active)
      // The longest gesture (Flight) settles at 1.72s.
      remaining = active ? 1850 : 1250 + Math.random() * 1300
      resume()
    }, remaining)
  }

  function pause() {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    remaining = Math.max(0, due - performance.now())
  }

  function playWhenVisible() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    function sync() {
      if (!reduced.matches && !document.hidden) return resume()
      pause()
      // CSS can finish a gesture in a hidden tab. Return to a resting frame
      // instead of resuming a timer that no longer matches the drawing.
      if (active) {
        active = undefined
        show(undefined)
        remaining = initialDelay
      }
    }
    reduced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      pause()
      reduced.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }

  return { pause, resume, playWhenVisible }
}

export function useGesture(motion: Motion | undefined, selection: readonly TestCase[], paused?: boolean) {
  const [active, show] = useState<Group>()
  const clock = useMemo(() => {
    if (motion === 'letter') return gestureClock(['Language'], show)
    if (motion === 'route') return gestureClock(['Practical'], show)
    if (motion === 'shuffle') return gestureClock(groups.filter(group => selection.some(t => t.group === group)), show)
  }, [motion, selection])

  useEffect(() => { show(undefined) }, [clock])
  useEffect(() => {
    if (!paused) return clock?.playWhenVisible()
  }, [clock, paused])
  return clock ? active : undefined
}
