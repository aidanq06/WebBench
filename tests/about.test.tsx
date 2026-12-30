import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import About from '../src/components/About'
import { Header } from '../src/components/Header'
import { defaultLayout } from '../src/landings'

const noop = () => {}

it('links to Methodology and About from setup and keeps the in-place guide during a run', () => {
  const props = { layout: defaultLayout, setLayout: noop, openMethod: noop, history: noop }
  const home = renderToStaticMarkup(<Header {...props} home />)
  const run = renderToStaticMarkup(<Header {...props} home={false} />)
  expect(home).toMatch(/href="#leaderboard".*href="#methodology".*href="#about"/)
  expect(run).not.toContain('href="#methodology"')
  expect(run).not.toContain('href="#about"')
  expect(run).toContain('aria-label="How it works"')
})

it('tells the story behind WebBench and links directly to the creator’s portfolio', () => {
  const html = renderToStaticMarkup(<About />)
  expect(html).toContain('About WebBench')
  expect(html).toContain('WebGPU')
  expect(html).toContain('chatbot')
  expect(html).toContain('reinforcement learning')
  expect(html).toContain('benchmarking')
  expect(html.match(/href="[^"]+"/g)).toEqual(['href="https://aidanquach.dev/"'])
  expect(html).not.toContain('<button')
})
