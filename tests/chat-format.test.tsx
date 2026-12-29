import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CopyButton, MessageBody } from '../src/chat/MessageBody'

function render(text: string) {
  return renderToStaticMarkup(<MessageBody text={text} />)
}

describe('chat replies', () => {
  it('separates paragraphs, headings, quotes and adjacent lists', () => {
    const html = render('# A **plan**\nFirst line\nSecond line.\n\n3. *Start*\n4. _Stop_\n- Check `x`\n> Done\n> Well done')
    expect(html).toContain('<h2>A <strong>plan</strong></h2><p>First line\nSecond line.</p>')
    expect(html).toContain('<ol start="3"><li><em>Start</em></li><li><em>Stop</em></li></ol>')
    expect(html).toContain('<ul><li>Check <code>x</code></li></ul><blockquote>Done\nWell done</blockquote>')
  })

  it('keeps unfinished code, whitespace and literal syntax while streaming', () => {
    const partial = '```ts\r\n  const x = "**bold**"\r\n  // second line'
    const html = render(partial)
    expect(html).toContain('<span>ts</span>')
    expect(html).toContain('aria-label="Copy code"')
    expect(html).toContain('<code>  const x = &quot;**bold**&quot;\n  // second line</code>')
    expect(render(partial + '\n```\nHello')).toContain('</pre></div><p>Hello</p>')
  })

  it('preserves incomplete emphasis, identifiers and arithmetic', () => {
    const text = 'my_variable_name = 1 * 2 * 3. **Still arriving*'
    expect(render(text)).toContain('<p>' + text + '</p>')
  })

  it('never turns model output into executable HTML or external resources', () => {
    const html = render('<img src="https://site.invalid">\n[x](javascript:alert(1))\n![x](https://site.invalid)\n```html\n<script>alert(1)</script>\n```')
    expect(html).not.toMatch(/<(img|script|a)\b/)
    expect(html).toContain('&lt;img')
    expect(html).toContain('&lt;script&gt;')
  })

  it('gives the icon-only action an accessible name', () => {
    expect(renderToStaticMarkup(<CopyButton text="Hello" />)).toContain('aria-label="Copy message"')
  })
})
