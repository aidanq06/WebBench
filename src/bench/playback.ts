export const gradeDelayMs = 650

// Give the question a beat, then ease into the text. Slow down at
// punctuation and let long backlogs catch up in small groups.
function playbackStep(text: string, offset: number) {
  const remaining = text.length - offset
  const last = text[offset - 1]
  const delay = !offset ? 320
    : last === '\n' ? 230
    : /[.!?]/.test(last) ? 150
    : /[,;:]/.test(last) ? 85
    : offset < 8 ? 75 : 32
  const count = remaining > 300 ? 3 : remaining > 150 ? 2 : 1
  return { delay, count }
}

function advance(text: string, offset: number, count: number) {
  for (let i = 0; i < count && offset < text.length; i++) {
    offset += text.codePointAt(offset)! > 0xffff ? 2 : 1
  }
  return offset
}

// A complete reply arriving in one burst sets the lower bound for playback.
export function typingTimeMs(text: string) {
  let time = 0, offset = 0
  while (offset < text.length) {
    const { delay, count } = playbackStep(text, offset)
    time += delay
    offset = advance(text, offset, count)
  }
  return time
}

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
      if (finished) timer = setTimeout(complete, gradeDelayMs)
      return
    }

    const { delay, count } = playbackStep(target, shown.length)
    timer = setTimeout(() => {
      timer = undefined
      shown = target.slice(0, advance(target, shown.length, count))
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
