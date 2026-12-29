import { memo, useEffect, useState, type ReactNode } from 'react'
import { Check, Copy, X } from 'lucide-react'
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

// Treat all generated content as text, including HTML, images and links.
function inline(text: string) {
  const tokens = /(`[^`\n]+`|\*\*[^*\n]+\*\*|(?<!\w)__[^_\n]+__(?!\w)|(?<!\*)\*(?=\S)[^*\n]+\*(?!\*)|(?<!\w)_(?=\S)[^_\n]+_(?!\w))/g
  return text.split(tokens).map((part, index) => {
    if (index % 2 === 0) return part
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
const startsBlock = [fence, heading, bullet, quote, rule]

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
