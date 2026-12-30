import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from '../src/App'

afterEach(() => vi.unstubAllGlobals())

it('ignores private links and saved designs before a session is verified', () => {
  const getItem = vi.fn((key: string) => key === 'webbench.layout' ? 'gallery' : null)
  vi.stubGlobal('localStorage', { getItem })
  vi.stubGlobal('location', new URL('https://webbench.example/?layout=deck&art=loop&line=2&demo=studio#illustrations'))
  const html = renderToStaticMarkup(<App />)
  expect(html).toContain('The model runs entirely on your device.')
  expect(html).toContain('data-art="fold"')
  expect(html).toContain('Previous model')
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
