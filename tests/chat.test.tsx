import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Chat from '../src/chat/Chat'
import { Header } from '../src/components/Header'
import { defaultLayout } from '../src/landings'
import { models } from '../src/inference'
import { sizeText } from '../src/components/ModelName'

const noop = () => {}

describe('free chat', () => {
  it('places chat and the question bank together on the home page', () => {
    const html = renderToStaticMarkup(<Header home layout={defaultLayout} setLayout={noop} about={noop} history={noop} />)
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
