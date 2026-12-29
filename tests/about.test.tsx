import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { bankSize } from '../src/bench/bank'
import { grade, tests } from '../src/bench/suite'
import About from '../src/components/About'
import { Header } from '../src/components/Header'
import { defaultLayout } from '../src/landings'

const noop = () => {}

it('links to About from setup and keeps the in-place guide during a run', () => {
  const props = { layout: defaultLayout, setLayout: noop, openMethod: noop, history: noop }
  const home = renderToStaticMarkup(<Header {...props} home />)
  const run = renderToStaticMarkup(<Header {...props} home={false} />)
  expect(home).toContain('href="#about"')
  expect(run).not.toContain('href="#about"')
  expect(run).toContain('aria-label="How it works"')
})

it('explains the live question bank and distinguishes the two kinds of simulated data', () => {
  const html = renderToStaticMarkup(<About sample={noop} />)
  expect(html).toContain('About WebBench')
  expect(html).toContain('href="#questions"')
  expect(html).toContain(bankSize.toLocaleString('en-US') + ' synthetic questions')
  expect(html).toContain(tests.length + ' tests')
  expect(html).toContain('href="#leaderboard"')
  expect(html).toContain('simulated runs')
  expect(html).toContain('Scripted · No download')
})

it('offers exactly one correct choice and keeps the proof hidden until an answer is picked', () => {
  const test = tests.find(item => item.id === 'spatial')!
  const html = renderToStaticMarkup(<About sample={noop} />)
  const choices = [...html.matchAll(/<button[^>]*aria-pressed="false"[^>]*>([^<]+)<\/button>/g)]
    .map(match => match[1])
  expect(html).toContain(test.question)
  expect(choices).toHaveLength(3)
  expect(choices.filter(choice => grade(test, choice).correct)).toEqual([test.expected])
  expect(html).not.toContain(test.proof)
  expect(html).not.toContain('ev-trace')
})
