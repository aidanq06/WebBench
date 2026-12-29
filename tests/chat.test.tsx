import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Chat from '../src/chat/Chat'
import type { Thread } from '../src/chat/session'
import { Header } from '../src/components/Header'
import { defaultLayout } from '../src/landings'
import { models } from '../src/inference'
import { sizeText } from '../src/components/ModelName'

const noop = () => {}

describe('chat sidebar', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  function renderSidebar(threads: Thread[], current: number | null) {
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => key === 'webbench.chats.v1' ? JSON.stringify({ threads, current }) : null,
    })
    const html = renderToStaticMarkup(<Chat model={models[0]} selectModel={noop} back={noop} />)
    const sidebar = html.match(/<aside\b[^>]*aria-label="Chat history"[^>]*>.*?<\/aside>/s)?.[0]
    expect(sidebar).toBeDefined()
    return sidebar!
  }

  it('offers a new chat before any conversations have been saved', () => {
    const sidebar = renderSidebar([], null)
    expect(sidebar).toContain('New chat')
    expect(sidebar).not.toContain('title="Delete chat"')
  })

  it('lists saved conversations, marks only the active chat and provides search and deletion', () => {
    const sidebar = renderSidebar([
      { id: 12, updated: 2000, turns: [{ modelId: models[1].id, prompt: 'Explain gravity', answer: 'Gravity attracts.' }] },
      { id: 11, updated: 1000, turns: [{ modelId: models[0].id, prompt: 'Name a moon', answer: 'Europa.' }] },
    ], 11)
    const buttons = sidebar.match(/<button\b.*?<\/button>/gs) ?? []
    expect(sidebar).toContain('aria-label="Search chats"')
    expect(buttons).toContainEqual(expect.stringMatching(/>Explain gravity</))
    expect(buttons.filter(button => button.includes('aria-current="true"'))).toEqual([
      expect.stringMatching(/>Name a moon</),
    ])
    expect(buttons.filter(button => button.includes('title="Delete chat"'))).toHaveLength(2)
  })
})

describe('free chat', () => {
  it('places chat and the question bank together on the home page', () => {
    const html = renderToStaticMarkup(<Header home layout={defaultLayout} setLayout={noop} openMethod={noop} history={noop} />)
    expect(html).toContain('aria-label="Free chat"')
    expect(html).toMatch(/href="#chat".*href="#questions"/)
  })

  it.each(models)('offers the selected $name $size and shows its first download', model => {
    const html = renderToStaticMarkup(<Chat model={model} selectModel={noop} back={noop} />)
    expect(html).toContain(`Choose model, ${model.name} ${model.size}`)
    expect(html).toContain(sizeText(model.downloadMB) + ' first download')
    expect(html).toContain('aria-label="New chat"')
    expect(html).toContain('aria-label="Message"')
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*aria-label="Send message"/)
    expect(html).not.toContain('Run benchmark')
  })
})
