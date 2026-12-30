import { memo, useEffect, useState, type ReactNode } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { renderToString } from 'katex'
import 'katex/dist/katex.min.css'
import './message-body.css'

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const [status, setStatus] = useState<'Copied' | 'Copy failed'>()
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(undefined), 1800)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied')
    } catch {
      setStatus('Copy failed')
    }
  }
  const Icon = status === 'Copied' ? Check : status ? X : Copy
  const title = status ?? label ?? 'Copy message'
  return (
    <button type="button" className={label ? 'plain' : 'round chat-copy'} onClick={copy} disabled={!text}
      aria-label={title} title={title} aria-live="polite">
      <Icon aria-hidden="true" />{label && title}
    </button>
  )
}

// Memoize complete equations while the rest of the reply streams in.
const Equation = memo(function Equation({ source }: { source: string }) {
  const displayMode = source.startsWith('$$') || source.startsWith('\\[')
  const delimiter = source.startsWith('$') && !displayMode ? 1 : 2
  const tex = source.slice(delimiter, -delimiter).trim()
  if (!tex) return source
  try {
    // Only KaTeX can produce markup here. Links, images and HTML commands stay disabled.
    const html = renderToString(tex, { displayMode, trust: false, maxSize: 10, maxExpand: 500 })
    return <span className={displayMode ? 'chat-equation' : 'chat-inline-math'} dir="ltr"
      dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return source
  }
})

// Keep code literal and match math before interpreting underscores as emphasis.
// Single-dollar math needs a tight pair so prices like "$5 and $10" stay text.
function inline(text: string) {
  const tokens = /(`[^`\n]+`|(?<!\\)\$\$[^\n]+?\$\$|\\\[[^\n]+?\\\]|\\\([^\n]+?\\\)|(?<![\\$])\$(?![\s$])[^$\n]+(?<![\s\\])\$(?![\d$])|\*\*[^*\n]+\*\*|(?<!\w)__[^_\n]+__(?!\w)|(?<!\*)\*(?=\S)[^*\n]+\*(?!\*)|(?<!\w)_(?=\S)[^_\n]+_(?!\w))/g
  return text.split(tokens).map((part, index) => {
    if (index % 2 === 0) return part
    if (part[0] === '$' || part[0] === '\\') return <Equation key={index} source={part} />
    if (part[0] === '`') return <code key={index}>{part.slice(1, -1)}</code>
    if (part[0] === part[1]) return <strong key={index}>{part.slice(2, -2)}</strong>
    return <em key={index}>{part.slice(1, -1)}</em>
  })
}

const fence = /^ {0,3}(`{3,}|~{3,})\s*([\w.+#-]*)/
const heading = /^ {0,3}(#{1,6})\s+(.+)/
const bullet = /^\s*([-*+]|(\d{1,9})[.)])\s+(.+)/
const quote = /^ {0,3}> ?/
const rule = /^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/
const mathFence = /^\s*(\$\$|\\\[)\s*$/
const startsBlock = [fence, heading, bullet, quote, rule, mathFence]

export const MessageBody = memo(function MessageBody({ text }: { text: string }) {
  const lines = text.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const key = i
    const line = lines[i++]
    if (!line.trim()) continue

    const start = line.match(fence)
    const title = line.match(heading)
    const first = line.match(bullet)
    const math = line.match(mathFence)
    if (start) {
      // Show a code block as it streams, before the closing fence arrives.
      const from = i
      while (i < lines.length && lines[i].trim() !== start[1]) i++
      const code = lines.slice(from, i).join('\n')
      if (i < lines.length) i++
      blocks.push(
        <div className="chat-code" key={key} dir="ltr">
          <div><span>{start[2] || 'Code'}</span><CopyButton label="Copy code" text={code} /></div>
          <pre tabIndex={0}><code>{code}</code></pre>
        </div>,
      )
    } else if (math) {
      const end = math[1] === '$$' ? '$$' : '\\]'
      while (i < lines.length && lines[i].trim() !== end && !fence.test(lines[i])) i++
      if (lines[i]?.trim() === end) {
        i++
        blocks.push(<Equation key={key} source={lines.slice(key, i).join('\n').trim()} />)
      } else {
        blocks.push(<p key={key}>{lines.slice(key, i).join('\n')}</p>)
      }
    } else if (title) {
      const Heading = title[1].length === 1 ? 'h2' : 'h3'
      blocks.push(<Heading key={key}>{inline(title[2])}</Heading>)
    } else if (first) {
      const List = first[2] ? 'ol' : 'ul'
      const items = [first[3]]
      while (i < lines.length) {
        const next = lines[i].match(bullet)
        if (!next || Boolean(next[2]) !== Boolean(first[2])) break
        items.push(next[3])
        i++
      }
      blocks.push(
        <List key={key} start={first[2] ? Number(first[2]) : undefined}>
          {items.map((item, n) => <li key={n}>{inline(item)}</li>)}
        </List>,
      )
    } else if (quote.test(line)) {
      while (i < lines.length && quote.test(lines[i])) i++
      const body = lines.slice(key, i).map(s => s.replace(quote, '')).join('\n')
      blocks.push(<blockquote key={key}>{inline(body)}</blockquote>)
    } else if (rule.test(line)) {
      blocks.push(<hr key={key} />)
    } else {
      while (i < lines.length && lines[i].trim() && !startsBlock.some(re => re.test(lines[i]))) i++
      blocks.push(<p key={key}>{inline(lines.slice(key, i).join('\n'))}</p>)
    }
  }
  return <div className="chat-body">{blocks}</div>
})
