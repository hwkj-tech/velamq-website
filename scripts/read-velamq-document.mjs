import fs from 'node:fs'
import path from 'node:path'

// Deliberately limited to the Markdown used by this manual. Reject unsupported
// tables/fences rather than silently dropping configuration examples.
export function readDocument(websiteRoot, version, id) {
  return readManualDocument(websiteRoot, `content/velamq/${version}/zh`, id)
}

export function readManualDocument(websiteRoot, directory, id) {
  const sourcePath = `${directory}/${id}.md`
  const raw = fs.readFileSync(path.join(websiteRoot, sourcePath), 'utf8')
  const lines = raw.split('\n')
  const title = lines.shift().replace(/^# /, '')
  const blocks = []
  const headings = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index].trim()
    if (!line) { index++; continue }
    if (line.startsWith('```')) {
      const language = line.slice(3)
      const code = []
      index++
      while (index < lines.length && lines[index].trim() !== '```') code.push(lines[index++])
      if (index === lines.length) throw new Error(`Unclosed code fence: ${id}`)
      index++
      blocks.push({ type: 'code', language, code: code.join('\n') })
      continue
    }
    const heading = /^(#{2,4}) (.+)$/.exec(line)
    if (heading) {
      const value = { id: `${id}-section-${headings.length + 1}`, level: heading[1].length, text: heading[2] }
      headings.push(value)
      blocks.push({ type: 'heading', ...value })
      index++
      continue
    }
    const image = /^!\[([^\]]+)\]\(([^)]+)\)$/.exec(line)
    if (image) {
      blocks.push({ type: 'image', alt: image[1], src: image[2] })
      index++
      continue
    }
    if (line.startsWith('|')) {
      const rows = []
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        rows.push(lines[index++].trim().slice(1, -1).split('|').map(cell => cell.trim()))
      }
      const headers = rows.shift()
      const divider = rows.shift()
      if (!divider?.every(cell => /^:?-+:?$/.test(cell)) || rows.some(row => row.length !== headers.length)) {
        throw new Error(`Invalid Markdown table: ${id}`)
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }
    const ordered = /^\d+\. /.test(line)
    const list = ordered ? /^\d+\. (.+)$/ : /^- (.+)$/
    if (list.test(line)) {
      const items = []
      while (index < lines.length && list.test(lines[index].trim())) items.push(list.exec(lines[index++].trim())[1])
      blocks.push({ type: 'list', ordered, items })
      continue
    }
    const paragraph = [line]
    index++
    while (index < lines.length && lines[index].trim()) {
      if (/^(#|```|\||- |\d+\. )/.test(lines[index])) break
      paragraph.push(lines[index++].trim())
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') })
  }
  const introduction = blocks.find(block => block.type === 'paragraph')
  return { id, title, summary: introduction?.text ?? '',
    sourcePath, headings,
    // The website already renders summary under the title.
    blocks: blocks.filter(block => block !== introduction) }
}
