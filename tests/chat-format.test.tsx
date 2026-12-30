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

  it('typesets indented limits as soon as their closing delimiters arrive', () => {
    const partial = '1. **Limit**\n\n   $$\n   \\lim_{x \\to 0} x^2 = 0'
    expect(render(partial)).not.toContain('katex')
    const html = render(partial + '\n   $$\n2. **Next**')
    expect(html).toContain('class="katex-display"')
    expect(html).toContain('<msup>')
    expect(html).not.toContain('$$')
    expect(html).toContain('<ol start="2">')
  })

  it('renders inline and display math without consuming prices or code', () => {
    const html = render('From $5 to $10. $a_i + b_j$ and \\(x^2\\).\n\n$$y = 1$$\n\\[\n\\frac{1}{2}\n\\]')
    expect(html).toContain('From $5 to $10.')
    expect(html.match(/class="chat-inline-math"/g)).toHaveLength(2)
    expect(html.match(/class="katex-display"/g)).toHaveLength(2)
    expect(html).toContain('<mfrac>')
    const code = render('`$a_i$`\n```tex\n$$x^2$$\n```')
    expect(code).toContain('<code>$a_i$</code>')
    expect(code).toContain('<code>$$x^2$$</code>')
    expect(code).not.toContain('katex')
  })

  it('keeps broken equations readable and disallows links and images in math', () => {
    expect(render('$$\\frac{1}{}{$$')).toContain('$$\\frac{1}{}{$$')
    const html = render('$$\\href{https://example.org}{link}\\includegraphics{image.jpg}$$')
    expect(html).not.toMatch(/<(a|img|script)\b/)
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
