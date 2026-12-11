// Text being edited with its selection. start and end are equal when only the
// cursor shows. Same as core/markdown/MarkdownEditing.kt.
export interface MarkdownEdit {
  readonly text: string
  readonly start: number
  readonly end: number
}

// The buttons of the Markdown toolbar, in the order they are shown (as on GitHub)
export const MARKDOWN_ACTIONS = [
  'HEADING',
  'BOLD',
  'ITALIC',
  'STRIKETHROUGH',
  'QUOTE',
  'CODE',
  'LINK',
  'NUMBERED_LIST',
  'BULLETED_LIST',
  'TASK_LIST',
] as const

export type MarkdownAction = (typeof MARKDOWN_ACTIONS)[number]

const LINK_PLACEHOLDER = 'url'
const CODE_FENCE = '```'

const headingPrefix = /^#{1,6} /
const quotePrefix = /^> ?/
const bulletPrefix = /^[-*+] (?!\[[ xX]] )/
const taskPrefix = /^[-*+] \[[ xX]] /
const numberPrefix = /^\d{1,9}[.)] /

// Any list marker, replaced when the line becomes another kind of list
const anyListPrefix = /^([-*+] \[[ xX]] |[-*+] |\d{1,9}[.)] )/

// A list item or a quote line, to go on with on the next line: indent, marker, text
const continuablePrefix = /^(\s*)([-*+] \[[ xX]] |[-*+] |\d{1,9}[.)] |> )(.*)$/
const numberMarker = /^(\d{1,9})([.)]) $/

const edit = (text: string, start: number, end: number = start): MarkdownEdit => ({
  text,
  start,
  end,
})

const replaceRange = (text: string, start: number, end: number, inserted: string): string =>
  text.slice(0, start) + inserted + text.slice(end)

export function applyMarkdownAction(current: MarkdownEdit, action: MarkdownAction): MarkdownEdit {
  const length = current.text.length
  const clamp = (value: number) => Math.min(Math.max(value, 0), length)
  const normalized = edit(
    current.text,
    clamp(Math.min(current.start, current.end)),
    clamp(Math.max(current.start, current.end)),
  )
  switch (action) {
    case 'BOLD':
      return toggleWrap(normalized, '**')
    case 'ITALIC':
      return toggleWrap(normalized, '_')
    case 'STRIKETHROUGH':
      return toggleWrap(normalized, '~~')
    case 'CODE':
      return code(normalized)
    case 'LINK':
      return link(normalized)
    case 'HEADING':
      return toggleLines(normalized, headingPrefix, null, () => '### ')
    case 'QUOTE':
      return toggleLines(normalized, quotePrefix, null, () => '> ')
    case 'BULLETED_LIST':
      return toggleLines(normalized, bulletPrefix, anyListPrefix, () => '- ')
    case 'TASK_LIST':
      return toggleLines(normalized, taskPrefix, anyListPrefix, () => '- [ ] ')
    case 'NUMBERED_LIST':
      return toggleLines(normalized, numberPrefix, anyListPrefix, (position) => `${position + 1}. `)
  }
}

// Puts the marker on both sides of the selection, or takes it away if it is
// already there. With no selection, the cursor lands between the two markers.
function toggleWrap({ text, start, end }: MarkdownEdit, marker: string): MarkdownEdit {
  const length = marker.length
  const around =
    start >= length && text.startsWith(marker, start - length) && text.startsWith(marker, end)
  if (around) {
    const unwrapped =
      text.slice(0, start - length) + text.slice(start, end) + text.slice(end + length)
    return edit(unwrapped, start - length, end - length)
  }
  const selected = text.slice(start, end)
  if (selected.length >= 2 * length && selected.startsWith(marker) && selected.endsWith(marker)) {
    const inner = selected.slice(length, selected.length - length)
    return edit(replaceRange(text, start, end, inner), start, start + inner.length)
  }
  return edit(
    replaceRange(text, start, end, marker + selected + marker),
    start + length,
    end + length,
  )
}

// Inline code, or a code block when the selection takes several lines
function code(current: MarkdownEdit): MarkdownEdit {
  const { text, start, end } = current
  const selected = text.slice(start, end)
  if (!selected.includes('\n')) return toggleWrap(current, '`')
  const before = start > 0 && text.charAt(start - 1) !== '\n' ? '\n' : ''
  const after = end < text.length && text.charAt(end) !== '\n' ? '\n' : ''
  const opening = `${before}${CODE_FENCE}\n`
  const block = `${opening}${selected}\n${CODE_FENCE}${after}`
  const newStart = start + opening.length
  return edit(replaceRange(text, start, end, block), newStart, newStart + selected.length)
}

// [text](url) with "url" selected, ready to be replaced. A selected address
// becomes the target and the cursor goes where the text is written.
function link({ text, start, end }: MarkdownEdit): MarkdownEdit {
  const selected = text.slice(start, end)
  if (selected.startsWith('http://') || selected.startsWith('https://')) {
    return edit(replaceRange(text, start, end, `[](${selected})`), start + 1)
  }
  const newText = replaceRange(text, start, end, `[${selected}](${LINK_PLACEHOLDER})`)
  if (selected === '') return edit(newText, start + 1)
  const urlStart = start + selected.length + 3
  return edit(newText, urlStart, urlStart + LINK_PLACEHOLDER.length)
}

// Adds a prefix to every line touched by the selection, or removes it when all
// of them already have it. replaced is another prefix the new one takes the
// place of (a list marker of another kind). prefix receives the position of the
// line among the changed ones.
function toggleLines(
  { text, start, end }: MarkdownEdit,
  existing: RegExp,
  replaced: RegExp | null,
  prefix: (position: number) => string,
): MarkdownEdit {
  const blockStart = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1
  const lineBreak = text.indexOf('\n', end)
  const blockEnd = lineBreak === -1 ? text.length : lineBreak
  const lines = text.slice(blockStart, blockEnd).split('\n')
  // Empty lines of a selection over several lines are left as they are
  const targets = new Set(
    lines.flatMap((line, index) => (lines.length === 1 || line.trim() !== '' ? [index] : [])),
  )
  const removing =
    targets.size > 0 && [...targets].every((index) => existing.test(lines[index] ?? ''))

  let position = 0
  const changed = lines.map((line, index) => {
    if (!targets.has(index)) return line
    if (removing) return line.replace(existing, '')
    return prefix(position++) + (replaced ? line.replace(replaced, '') : line)
  })
  const newBlock = changed.join('\n')
  const newText = replaceRange(text, blockStart, blockEnd, newBlock)
  if (start !== end || lines.length !== 1) {
    return edit(newText, blockStart, blockStart + newBlock.length)
  }
  // A cursor stays in the same place of its text
  const shift = newBlock.length - (lines[0] ?? '').length
  const cursor = Math.min(Math.max(start + shift, blockStart), blockStart + newBlock.length)
  return edit(newText, cursor)
}

// Called after each change of the field: when a line break was just typed at
// the end of a list item or a quote, the next line starts with the same marker
// (the next number for a numbered list). A break typed on an empty item ends
// the list instead and removes it. Returns null when nothing has to change.
export function continueMarkdownList(
  before: MarkdownEdit,
  after: MarkdownEdit,
): MarkdownEdit | null {
  const cursor = after.start
  const typedBreak =
    before.start === before.end &&
    after.start === after.end &&
    after.text.length === before.text.length + 1 &&
    cursor === before.start + 1 &&
    after.text.charAt(cursor - 1) === '\n' &&
    after.text.slice(0, cursor - 1) + after.text.slice(cursor) === before.text
  if (!typedBreak) return null

  const lineStart = cursor < 2 ? 0 : after.text.lastIndexOf('\n', cursor - 2) + 1
  const line = after.text.slice(lineStart, cursor - 1)
  const match = continuablePrefix.exec(line)
  if (!match) return null
  const indent = match[1] ?? ''
  const marker = match[2] ?? ''
  const content = match[3] ?? ''
  if (content.trim() === '') {
    return edit(after.text.slice(0, lineStart) + after.text.slice(cursor), lineStart)
  }
  const number = numberMarker.exec(marker)
  const next = number
    ? `${Number(number[1]) + 1}${number[2] ?? '.'} `
    : marker.replace('[x]', '[ ]').replace('[X]', '[ ]')
  const inserted = indent + next
  return edit(replaceRange(after.text, cursor, cursor, inserted), cursor + inserted.length)
}
