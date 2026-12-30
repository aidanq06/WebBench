import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { PageBoundary } from '../src/components/PageBoundary'

it('renders the requested page without a wrapper when it loads', () => {
  expect(renderToStaticMarkup(<PageBoundary><main>Chat</main></PageBoundary>)).toBe('<main>Chat</main>')
})

it('replaces a failed page with manual recovery options', () => {
  // Server rendering does not run error boundaries, so apply React’s error transition directly.
  const boundary = new PageBoundary({ children: <main>Chat</main> })
  boundary.state = PageBoundary.getDerivedStateFromError()
  const html = renderToStaticMarkup(boundary.render())
  expect(html).not.toContain('Chat')
  expect(html).toContain('role="alert"')
  expect(html).toContain('>Reload page</button>')
  expect(html).toContain('href="/">Go home</a>')
})
