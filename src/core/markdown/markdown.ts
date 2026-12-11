// A small Markdown reader, close to what GitHub accepts in comments: headings,
// bold, italic, strikethrough, inline code and code blocks, links, quotes,
// bulleted, numbered and task lists, horizontal rules. Line breaks inside a
// paragraph are kept. Same as core/markdown/Markdown.kt: the plain text it
// gives must stay identical on both sides, the exercises depend on it.

export type MarkdownInline =
  | { readonly type: 'TEXT'; readonly value: string }
  | { readonly type: 'BOLD'; readonly children: readonly MarkdownInline[] }
  | { readonly type: 'ITALIC'; readonly children: readonly MarkdownInline[] }
  | { readonly type: 'STRIKETHROUGH'; readonly children: readonly MarkdownInline[] }
  | { readonly type: 'CODE'; readonly value: string }
  | { readonly type: 'LINK'; readonly children: readonly MarkdownInline[]; readonly url: string }

export type MarkdownListKind = 'BULLET' | 'NUMBERED' | 'TASK'

// depth counts the indentation, two spaces per level. marker is the number
// written for a numbered item ("3."), checked is only used by tasks.
export interface MarkdownListItem {
  readonly type: 'LIST_ITEM'
  readonly kind: MarkdownListKind
  readonly inlines: readonly MarkdownInline[]
  readonly depth: number
  readonly marker: string
  readonly checked: boolean
}

export type MarkdownBlock =
  | {
      readonly type: 'HEADING'
      readonly level: number
      readonly inlines: readonly MarkdownInline[]
    }
  | { readonly type: 'PARAGRAPH'; readonly inlines: readonly MarkdownInline[] }
  | { readonly type: 'QUOTE'; readonly blocks: readonly MarkdownBlock[] }
  | MarkdownListItem
  | { readonly type: 'CODE_BLOCK'; readonly code: string }
  | { readonly type: 'RULE' }

const headingRegex = /^ {0,3}(#{1,6})(?:\s+(.*?))?(?:\s+#+)?\s*$/
const ruleRegex = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/
const quoteRegex = /^ {0,3}> ?(.*)$/
const listRegex = /^( *)([-*+]|\d{1,9}[.)])(?:\s+(.*))?$/
const taskRegex = /^\[([ xX])](?:\s+(.*))?$/
const fenceRegex = /^ {0,3}```.*$/

const SPACES_PER_DEPTH = 2
const MAX_DEPTH = 4
const ESCAPABLE = '\\`*_{}[]()#+-.!~>|'
const LINK_SCHEMES = ['https://', 'http://', 'mailto:']

const isBlank = (text: string): boolean => text.trim() === ''
const isWhitespace = (char: string | undefined): boolean => char !== undefined && /\s/.test(char)
const isLetterOrDigit = (char: string | undefined): boolean =>
  char !== undefined && /[\p{L}\p{Nd}]/u.test(char)

export function parseMarkdown(text: string): MarkdownBlock[] {
  return parseLines(text.replace(/\r\n/g, '\n').split('\n'))
}

function parseLines(lines: readonly string[]): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index] ?? ''
    if (isBlank(line)) {
      index++
      continue
    }
    if (fenceRegex.test(line)) {
      const code: string[] = []
      index++
      while (index < lines.length && !fenceRegex.test(lines[index] ?? '')) {
        code.push(lines[index] ?? '')
        index++
      }
      // Skips the closing fence; an unclosed block runs to the end
      index++
      blocks.push({ type: 'CODE_BLOCK', code: code.join('\n') })
      continue
    }
    const heading = headingRegex.exec(line)
    if (heading) {
      blocks.push({
        type: 'HEADING',
        level: heading[1]?.length ?? 1,
        inlines: parseInlines(heading[2] ?? ''),
      })
      index++
      continue
    }
    if (ruleRegex.test(line)) {
      blocks.push({ type: 'RULE' })
      index++
      continue
    }
    if (quoteRegex.test(line)) {
      const quoted: string[] = []
      while (index < lines.length) {
        const match = quoteRegex.exec(lines[index] ?? '')
        if (!match) break
        quoted.push(match[1] ?? '')
        index++
      }
      blocks.push({ type: 'QUOTE', blocks: parseLines(quoted) })
      continue
    }
    if (listRegex.test(line)) {
      const itemLines = [line]
      index++
      while (index < lines.length && isContinuation(lines[index] ?? '')) {
        itemLines.push((lines[index] ?? '').trim())
        index++
      }
      blocks.push(listItem(itemLines))
      continue
    }
    const paragraph = [line.trim()]
    index++
    while (index < lines.length && isContinuation(lines[index] ?? '')) {
      paragraph.push((lines[index] ?? '').trim())
      index++
    }
    blocks.push({ type: 'PARAGRAPH', inlines: parseInlines(paragraph.join('\n')) })
  }
  return blocks
}

// A line that goes on with the paragraph or the list item above it
function isContinuation(line: string): boolean {
  return (
    !isBlank(line) &&
    !fenceRegex.test(line) &&
    !headingRegex.test(line) &&
    !ruleRegex.test(line) &&
    !quoteRegex.test(line) &&
    !listRegex.test(line)
  )
}

function listItem(lines: readonly string[]): MarkdownListItem {
  const match = listRegex.exec(lines[0] ?? '')
  const indent = match?.[1] ?? ''
  const marker = match?.[2] ?? '-'
  const first = match?.[3] ?? ''
  const rest = lines.slice(1)
  const depth = Math.min(Math.floor(indent.length / SPACES_PER_DEPTH), MAX_DEPTH)
  const numbered = /^\d/.test(marker)
  const task = numbered ? null : taskRegex.exec(first)
  if (task) {
    return {
      type: 'LIST_ITEM',
      kind: 'TASK',
      inlines: parseInlines([task[2] ?? '', ...rest].join('\n')),
      depth,
      marker: '',
      checked: task[1] !== ' ',
    }
  }
  return {
    type: 'LIST_ITEM',
    kind: numbered ? 'NUMBERED' : 'BULLET',
    inlines: parseInlines([first, ...rest].join('\n')),
    depth,
    marker: numbered ? `${marker.slice(0, -1)}.` : '',
    checked: false,
  }
}

// Markers tried in this order: the double ones first, so "**" is not read as two "*"
const EMPHASIS_MARKERS = ['**', '__', '~~', '*', '_'] as const

export function parseInlines(text: string): MarkdownInline[] {
  const result: MarkdownInline[] = []
  let buffer = ''
  const flush = () => {
    if (buffer !== '') {
      result.push({ type: 'TEXT', value: buffer })
      buffer = ''
    }
  }

  let index = 0
  while (index < text.length) {
    const char = text.charAt(index)
    const next = text.charAt(index + 1)
    if (char === '\\' && next !== '' && ESCAPABLE.includes(next)) {
      buffer += next
      index += 2
      continue
    }
    if (char === '`') {
      const end = text.indexOf('`', index + 1)
      if (end > index + 1) {
        flush()
        result.push({ type: 'CODE', value: text.slice(index + 1, end) })
        index = end + 1
        continue
      }
    }
    if (char === '[') {
      const link = readLink(text, index)
      if (link) {
        flush()
        result.push(link.inline)
        index = link.end
        continue
      }
    }
    const emphasis = readEmphasis(text, index)
    if (emphasis) {
      flush()
      result.push(emphasis.inline)
      index = emphasis.end
      continue
    }
    buffer += char
    index++
  }
  flush()
  return result
}

interface Read {
  readonly inline: MarkdownInline
  readonly end: number
}

// [text](url): the link and the index right after it, or null if it is not one.
// An address without a known scheme gives its text only.
function readLink(text: string, start: number): Read | null {
  const close = text.indexOf(']', start + 1)
  if (close === -1 || close + 1 >= text.length || text.charAt(close + 1) !== '(') return null
  const end = text.indexOf(')', close + 2)
  if (end === -1) return null
  const url = text.slice(close + 2, end).trim()
  if (/\s/.test(url)) return null
  const label = text.slice(start + 1, close)
  const lower = url.toLowerCase()
  const inline: MarkdownInline = LINK_SCHEMES.some((scheme) => lower.startsWith(scheme))
    ? { type: 'LINK', children: parseInlines(label), url }
    : { type: 'TEXT', value: label }
  return { inline, end: end + 1 }
}

function readEmphasis(text: string, start: number): Read | null {
  for (const marker of EMPHASIS_MARKERS) {
    if (!text.startsWith(marker, start) || !canOpen(text, start, marker)) continue
    const close = findClosing(text, start + marker.length, marker)
    if (close === null) continue
    const children = parseInlines(text.slice(start + marker.length, close))
    const inline: MarkdownInline =
      marker === '**' || marker === '__'
        ? { type: 'BOLD', children }
        : marker === '~~'
          ? { type: 'STRIKETHROUGH', children }
          : { type: 'ITALIC', children }
    return { inline, end: close + marker.length }
  }
  return null
}

// An opening marker is followed by text, not a space. "_" inside a word
// (snake_case) and a lone "*" next to another "*" are not markers.
function canOpen(text: string, start: number, marker: string): boolean {
  const next = text[start + marker.length]
  if (next === undefined || isWhitespace(next)) return false
  if (marker.length === 1 && next === marker) return false
  if (marker.startsWith('_') && isLetterOrDigit(text[start - 1])) return false
  return true
}

function findClosing(text: string, from: number, marker: string): number | null {
  let index = from + 1
  while (index <= text.length - marker.length) {
    if (text.charAt(index) === '\\') {
      index += 2
      continue
    }
    if (text.startsWith(marker, index) && isClosing(text, index, marker)) return index
    index++
  }
  return null
}

function isClosing(text: string, index: number, marker: string): boolean {
  const before = text[index - 1]
  if (isWhitespace(before)) return false
  const after = text[index + marker.length]
  if (marker.length === 1 && (before === marker || after === marker)) return false
  if (marker.startsWith('_') && isLetterOrDigit(after)) return false
  return true
}

// The text without its Markdown: what the exercises hide and correct. List
// markers, quote signs and heading signs go too; the lines and paragraphs stay.
export function markdownToPlainText(text: string): string {
  let result = ''
  let previous: MarkdownBlock | null = null
  const appendBlocks = (blocks: readonly MarkdownBlock[]) => {
    for (const block of blocks) {
      if (block.type === 'RULE') continue
      if (block.type === 'QUOTE') {
        appendBlocks(block.blocks)
        continue
      }
      if (previous !== null) {
        const bothItems = previous.type === 'LIST_ITEM' && block.type === 'LIST_ITEM'
        result += bothItems ? '\n' : '\n\n'
      }
      result += block.type === 'CODE_BLOCK' ? block.code : plainInlines(block.inlines)
      previous = block
    }
  }
  appendBlocks(parseMarkdown(text))
  return result
}

function plainInlines(inlines: readonly MarkdownInline[]): string {
  return inlines
    .map((inline) => {
      switch (inline.type) {
        case 'TEXT':
        case 'CODE':
          return inline.value
        default:
          return plainInlines(inline.children)
      }
    })
    .join('')
}
