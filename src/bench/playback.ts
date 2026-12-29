// WebLLM can deliver a whole sentence between browser paints. Keep just the
// latest cumulative reply and a cursor, independent of the worker's clock.
export function createPlayback(show: (text: string) => void, done: () => void) {
  let target = ''
  let shown = ''
  let finished = false
  let paused = false
  let immediate = false
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined

  function cancel() {
    clearTimeout(timer)
    timer = undefined
  }

  function complete() {
    stopped = true
    done()
  }

  function schedule() {
    if (stopped || paused || timer !== undefined) return
    if (immediate) {
      if (shown !== target) {
        shown = target
        show(shown)
      }
      if (finished) complete()
      return
    }

    if (shown === target) {
      if (finished) timer = setTimeout(complete, 650)
      return
    }

    // Give the question a beat, then ease into the text. Slow down at
    // punctuation and let long backlogs catch up in small groups.
    const remaining = target.length - shown.length
    const delay = !shown ? 320
      : shown.endsWith('\n') ? 230
      : /[.!?]$/.test(shown) ? 150
      : /[,;:]$/.test(shown) ? 85
      : shown.length < 8 ? 75 : 32
    timer = setTimeout(() => {
      timer = undefined
      const count = remaining > 300 ? 3 : remaining > 150 ? 2 : 1
      let end = shown.length
      for (let i = 0; i < count && end < target.length; i++) {
        end += target.codePointAt(end)! > 0xffff ? 2 : 1
      }
      shown = target.slice(0, end)
      show(shown)
      schedule()
    }, delay)
  }

  function receive(text: string, final: boolean) {
    if (stopped || finished) return
    finished = final
    target = text
    if (!target.startsWith(shown)) {
      cancel()
      shown = ''
      show(shown)
    }
    schedule()
  }

  return {
    push: (text: string) => receive(text, false),
    finish: (text: string) => receive(text, true),
    reveal() {
      cancel()
      immediate = true
      schedule()
    },
    pause(value: boolean) {
      if (paused === value) return
      paused = value
      cancel()
      schedule()
    },
    stop() {
      stopped = true
      cancel()
    },
  }
}
