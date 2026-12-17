import { Fragment, type ReactNode } from 'react'

type Block =
  | { kind: 'h'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }

function parse(content: string): Block[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const line = raw.trim()
    if (!line) {
      i++
      continue
    }
    if (line.startsWith('## ')) {
      blocks.push({ kind: 'h', text: line.slice(3).trim() })
      i++
      continue
    }
    if (line.startsWith('### ')) {
      blocks.push({ kind: 'h', text: line.slice(4).trim() })
      i++
      continue
    }
    if (line.startsWith('- ')) {
      const items: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(lines[i].trim().slice(2).trim())
        i++
      }
      blocks.push({ kind: 'ul', items })
      continue
    }
    if (/^\d+[.、]\s*/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+[.、]\s*/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.、]\s*/, ''))
        i++
      }
      blocks.push({ kind: 'ol', items })
      continue
    }
    if (line.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push({ kind: 'quote', lines: quoteLines })
      continue
    }
    // 普通段落：连续非空、非特殊行合并
    const para: string[] = [line]
    i++
    while (i < lines.length) {
      const next = lines[i].trim()
      if (!next || next.startsWith('#') || next.startsWith('- ') || next.startsWith('>') || /^\d+[.、]\s*/.test(next)) {
        break
      }
      para.push(next)
      i++
    }
    blocks.push({ kind: 'p', text: para.join('\n') })
  }
  return blocks
}

/** 行内格式：**加粗** 与换行 */
function inline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>
    }
    const segs = part.split('\n')
    return (
      <Fragment key={key}>
        {segs.map((s, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {s}
          </Fragment>
        ))}
      </Fragment>
    )
  })
}

/** 轻量 Markdown 渲染：支持 ## 小标题、- 无序列表、1. 有序列表、> 引用、**加粗** */
export function MarkdownLite({ content }: { content: string }) {
  const blocks = parse(content || '')
  return (
    <div className="md">
      {blocks.map((b, i) => {
        if (b.kind === 'h') return <h2 key={i}>{inline(b.text, `h${i}`)}</h2>
        if (b.kind === 'p') return <p key={i}>{inline(b.text, `p${i}`)}</p>
        if (b.kind === 'quote')
          return (
            <blockquote key={i}>
              {b.lines.map((l, j) => (
                <Fragment key={j}>
                  {j > 0 && <br />}
                  {inline(l, `q${i}-${j}`)}
                </Fragment>
              ))}
            </blockquote>
          )
        if (b.kind === 'ul')
          return (
            <ul key={i}>
              {b.items.map((it, j) => (
                <li key={j}>{inline(it, `u${i}-${j}`)}</li>
              ))}
            </ul>
          )
        return (
          <ol key={i}>
            {b.items.map((it, j) => (
              <li key={j}>{inline(it, `o${i}-${j}`)}</li>
            ))}
          </ol>
        )
      })}
    </div>
  )
}
