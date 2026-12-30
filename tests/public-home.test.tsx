import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from '../src/App'
import { groups } from '../src/bench/suite'

afterEach(() => vi.unstubAllGlobals())

it('opens Notebook with four worked examples and the benchmark controls', () => {
  vi.stubGlobal('location', new URL('https://webbench.example/'))
  const html = renderToStaticMarkup(<App />)
  expect(html).toContain('data-demo="notebook"')
  expect(html.match(/data-art="fold"/g)).toHaveLength(groups.length)
  for (const group of groups) expect(html).toContain('Preview ' + group + ',')
  expect(html).toContain('Where does the token from A1 finish?')
  expect(html).toContain('Start at A1 and follow the arrows.')
  expect(html).toContain('Choose model, Qwen3 0.6B')
  expect(html).toContain('Edit tests, 12 tests selected')
  expect(html).toContain('Run 12 tests')
  expect(html).toContain('Try a sample run')
})

it('ignores private links and saved designs before a session is verified', () => {
  const getItem = vi.fn((key: string) => key === 'webbench.layout' ? 'gallery' : null)
  vi.stubGlobal('localStorage', { getItem })
  vi.stubGlobal('location', new URL('https://webbench.example/?layout=deck&art=loop&line=2&demo=studio#illustrations'))
  const html = renderToStaticMarkup(<App />)
  expect(html).toContain('The model runs entirely on your device.')
  expect(html).toContain('data-art="fold"')
  expect(html).toContain('data-demo="notebook"')
  expect(html).not.toContain('data-demo="studio"')
  expect(html).not.toMatch(/Home layout|Browse illustrations|Subtitle preview|Unlock prototypes|Question demo preview/)
  expect(getItem).not.toHaveBeenCalledWith('webbench.layout')
  expect(getItem).not.toHaveBeenCalledWith('webbench.art')
})

it('shows only the lock on the owner entry route before authentication', () => {
  vi.stubGlobal('location', new URL('https://webbench.example/#owner'))
  const html = renderToStaticMarkup(<App />)
  expect(html).toContain('Unlock prototypes')
  expect(html).not.toMatch(/Home layout|Browse illustrations|Preview Fold motion/)
})

it.each(['localhost', '127.0.0.1', '[::1]'])('shows the lock on the local homepage at %s', host => {
  vi.stubGlobal('location', new URL(`http://${host}:5173/`))
  const html = renderToStaticMarkup(<App />)
  expect(html).toMatch(/aria-label="Change theme".*aria-label="Unlock prototypes".*<\/button><\/nav>/)
  expect(html).not.toMatch(/Home layout|Browse illustrations|Preview Fold motion/)
})

it.each(['webbench.example', 'localhost.example'])('hides the lock on first visit to %s', host => {
  vi.stubGlobal('location', new URL(`https://${host}/`))
  vi.stubGlobal('localStorage', { getItem: () => null })
  expect(renderToStaticMarkup(<App />)).not.toContain('Unlock prototypes')
})

it('remembers the lock on a deployed site without granting access to the tools', () => {
  vi.stubGlobal('location', new URL('https://webbench.example/'))
  vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'webbench.showOwnerLock' ? '1' : null })
  const html = renderToStaticMarkup(<App />)
  expect(html).toContain('aria-label="Unlock prototypes"')
  expect(html).not.toMatch(/Lock prototypes|Home layout|Browse illustrations|Preview Fold motion/)
})
