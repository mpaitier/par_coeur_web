import {
  SEPARATOR_CHARS,
  TERM_SEPARATORS,
  type CustomSeparators,
  type ParsedTerm,
  type ParsedTermList,
  type SkippedLine,
  type TermSeparator,
} from '../entities/TermList'

const BYTE_ORDER_MARK = '\uFEFF'
const QUOTE = '"'

export interface ParseTermListOptions {
  // null: given by an Anki header or found in the text
  readonly separator?: TermSeparator | null
  readonly joinLooseLines?: boolean
  readonly custom?: CustomSeparators | null
}

// Reads a list of terms written one per line: "term<separator>definition".
// A port of ParseTermListUseCase.kt, with the same tests.
//
// - The separator is the one asked for, or the one named by an Anki header
//   (#separator:tab), or else the one found on most lines: tab first, then
//   semicolon, colon and comma.
// - Only the first separator of a line counts: a definition may contain it.
//   With tabs, the columns after the second one are left out (tags of Anki).
// - A field between double quotes may hold the separator and line breaks,
//   like in a CSV, and "" stands for one quote. Quotes count only around a
//   whole field: elsewhere they are kept as written.
// - The header lines of an Anki export (#html:true, #tags column:3...) are
//   read and left out. With #html:true, the HTML becomes text and Markdown.
// - joinLooseLines: a line without separator continues the definition above
//   it, as in the exports of Quizlet where long definitions are cut.
//   Otherwise it is skipped, like a line without term or without definition.
// - custom: separators typed by the user, used as they are. The elements are
//   cut at each row separator (a line break when empty), then at the first
//   term separator; quotes and headers are not read.
export function parseTermList(
  text: string,
  { separator = null, joinLooseLines = false, custom = null }: ParseTermListOptions = {},
): ParsedTermList {
  const normalized = (text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text)
    .replaceAll('\r\n', '\n')
    .replaceAll('\r', '\n')
  if (custom !== null) return parseCustom(normalized, custom, joinLooseLines)
  const header = readHeader(normalized)
  const chosen = separator ?? header.separator ?? detectSeparator(header.body)
  const separatorChar = SEPARATOR_CHARS[chosen]
  const records = splitRecords(header.body, separatorChar, header.lineCount + 1)

  const terms: ParsedTerm[] = []
  const skipped: SkippedLine[] = []
  // The last line read gave an entry, so a loose line can continue it
  let canJoin = false
  let blankBefore = false

  for (const record of records) {
    const fields = record.fields.filter((_, index) => !header.excludedColumns.has(index + 1))
    if (fields.every(isBlank)) {
      blankBefore = true
      continue
    }
    if (fields.length < 2) {
      const last = terms.at(-1)
      if (joinLooseLines && canJoin && last !== undefined) {
        const joint = blankBefore ? '\n\n' : '\n'
        const content = last.entry.content + joint + clean(fields[0] ?? '', header.html)
        terms[terms.length - 1] = { ...last, entry: { ...last.entry, content } }
      } else {
        skipped.push({ line: record.line, text: record.raw, reason: 'NO_SEPARATOR' })
        canJoin = false
      }
      blankBefore = false
      continue
    }
    blankBefore = false
    const term = clean(fields[0] ?? '', header.html)
    const rest = chosen === 'TAB' ? (fields[1] ?? '') : fields.slice(1).join(separatorChar)
    const content = clean(rest, header.html)
    canJoin = term !== '' && content !== ''
    if (term === '') skipped.push({ line: record.line, text: record.raw, reason: 'EMPTY_TERM' })
    else if (content === '') {
      skipped.push({ line: record.line, text: record.raw, reason: 'EMPTY_CONTENT' })
    } else terms.push({ line: record.line, entry: { term, content } })
  }
  return { separator: chosen, terms, skipped }
}

function parseCustom(
  text: string,
  custom: CustomSeparators,
  joinLooseLines: boolean,
): ParsedTermList {
  const rowSeparator = custom.row === '' ? '\n' : custom.row
  const terms: ParsedTerm[] = []
  const skipped: SkippedLine[] = []
  let canJoin = false
  let line = 1
  let start = 0
  while (start <= text.length) {
    const found = text.indexOf(rowSeparator, start)
    const end = found < 0 ? text.length : found
    const row = text.slice(start, end)
    // Line of the first character of the element, after the line breaks that open it
    const rowLine = line + countLineBreaks(/^\s*/.exec(row)?.[0] ?? '')
    line += countLineBreaks(row) + countLineBreaks(rowSeparator)
    start = end + rowSeparator.length

    if (isBlank(row)) continue
    const raw = row.trim()
    const index = custom.term === '' ? -1 : row.indexOf(custom.term)
    if (index < 0) {
      const last = terms.at(-1)
      if (joinLooseLines && canJoin && last !== undefined) {
        const content = last.entry.content + '\n' + raw
        terms[terms.length - 1] = { ...last, entry: { ...last.entry, content } }
      } else {
        skipped.push({ line: rowLine, text: raw, reason: 'NO_SEPARATOR' })
        canJoin = false
      }
      continue
    }
    const term = row.slice(0, index).trim()
    const content = row.slice(index + custom.term.length).trim()
    canJoin = term !== '' && content !== ''
    if (term === '') skipped.push({ line: rowLine, text: raw, reason: 'EMPTY_TERM' })
    else if (content === '') skipped.push({ line: rowLine, text: raw, reason: 'EMPTY_CONTENT' })
    else terms.push({ line: rowLine, entry: { term, content } })
  }
  return { separator: null, terms, skipped }
}

// What the first lines of an Anki export tell, and the text after them
interface Header {
  readonly body: string
  readonly lineCount: number
  readonly separator: TermSeparator | null
  readonly html: boolean
  readonly excludedColumns: ReadonlySet<number>
}

const HEADER_LINE = /^#([a-z ]+):(.*)$/i
const HEADER_KEYS = new Set(['separator', 'html', 'tags', 'columns', 'notetype', 'deck'])

function readHeader(text: string): Header {
  const lines = text.split('\n')
  let separator: TermSeparator | null = null
  let html = false
  const excluded = new Set<number>()
  let count = 0
  while (count < lines.length) {
    const match = HEADER_LINE.exec((lines[count] ?? '').trim())
    if (match === null) break
    const key = (match[1] ?? '').trim().toLowerCase()
    const value = (match[2] ?? '').trim()
    // "#Mitose: division..." is a term, not a header
    if (!HEADER_KEYS.has(key) && !key.endsWith(' column')) break
    if (key === 'separator') separator = separatorNamed(value)
    else if (key === 'html') html = value.toLowerCase() === 'true'
    else if (key.endsWith(' column') && /^[+-]?\d+$/.test(value)) excluded.add(Number(value))
    count++
  }
  return {
    body: lines.slice(count).join('\n'),
    lineCount: count,
    separator,
    html,
    excludedColumns: excluded,
  }
}

function separatorNamed(value: string): TermSeparator | null {
  switch (value.toLowerCase()) {
    case 'tab':
    case '\t':
      return 'TAB'
    case 'semicolon':
    case ';':
      return 'SEMICOLON'
    case 'colon':
    case ':':
      return 'COLON'
    case 'comma':
    case ',':
      return 'COMMA'
    default:
      return null
  }
}

// The first separator found on at least half of the lines, or else the most
// frequent one
function detectSeparator(text: string): TermSeparator {
  const lines = text.split('\n').filter((it) => !isBlank(it))
  const counts = new Map(
    TERM_SEPARATORS.map((separator) => [
      separator,
      lines.filter((it) => it.includes(SEPARATOR_CHARS[separator])).length,
    ]),
  )
  const count = (separator: TermSeparator) => counts.get(separator) ?? 0
  const half = TERM_SEPARATORS.find((it) => count(it) * 2 >= lines.length && count(it) > 0)
  if (half !== undefined) return half
  // The first one of the most frequent, like maxBy in Kotlin
  return TERM_SEPARATORS.reduce((best, it) => (count(it) > count(best) ? it : best))
}

// A line of the list, or several when a quoted field holds line breaks
interface ListRecord {
  readonly line: number
  readonly fields: readonly string[]
  readonly raw: string
}

function splitRecords(text: string, separator: string, firstLine: number): ListRecord[] {
  const records: ListRecord[] = []
  let index = 0
  let line = firstLine
  while (index < text.length) {
    const start = index
    const startLine = line
    const fields: string[] = []
    for (;;) {
      const quoted = readQuotedField(text, index, separator)
      if (quoted !== null) {
        fields.push(quoted.value)
        line += quoted.lineBreaks
        index = quoted.end
      } else {
        let end = index
        while (end < text.length && text[end] !== separator && text[end] !== '\n') end++
        fields.push(text.slice(index, end))
        index = end
      }
      if (index < text.length && text[index] === separator) index++
      else break
    }
    records.push({ line: startLine, fields, raw: text.slice(start, index) })
    // Skips the line break that ends the record
    if (index < text.length) {
      index++
      line++
    }
  }
  return records
}

// end is the position right after the field and the spaces that follow it
interface QuotedField {
  readonly value: string
  readonly end: number
  readonly lineBreaks: number
}

// A field between quotes, starting at start (spaces allowed before), or null
// when the field is not entirely quoted: no closing quote, or text between the
// closing quote and the end of the field
function readQuotedField(text: string, start: number, separator: string): QuotedField | null {
  let index = skipSpaces(text, start, separator)
  if (index >= text.length || text[index] !== QUOTE) return null
  index++
  let value = ''
  let lineBreaks = 0
  for (;;) {
    if (index >= text.length) return null
    const char = text[index]
    if (char === QUOTE) {
      if (text[index + 1] === QUOTE) {
        value += QUOTE
        index += 2
        continue
      }
      break
    }
    if (char === '\n') lineBreaks++
    value += char
    index++
  }
  const end = skipSpaces(text, index + 1, separator)
  const closesField = end >= text.length || text[end] === separator || text[end] === '\n'
  return closesField ? { value, end, lineBreaks } : null
}

function skipSpaces(text: string, start: number, separator: string): number {
  // Tabs are spaces unless they separate the fields
  const spaces = separator === '\t' ? ' ' : ' \t'
  let index = start
  while (index < text.length && spaces.includes(text[index] ?? '')) index++
  return index
}

const isBlank = (text: string): boolean => text.trim() === ''

const countLineBreaks = (text: string): number => text.split('\n').length - 1

const clean = (field: string, html: boolean): string => (html ? htmlToText(field) : field).trim()

// Line breaks stay line breaks, bold and italic become Markdown, the other
// tags go
function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>|<\/(div|p|li)>/gi, '\n')
    .replace(/<\/?(b|strong)>/gi, '**')
    .replace(/<\/?(i|em)>/gi, '_')
    .replace(/<[^>]*>/g, '')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replace(/&#(\d+);/g, (match, digits: string) => {
      const code = Number(digits)
      return code <= 0x10ffff ? String.fromCodePoint(code) : match
    })
    .replaceAll('&amp;', '&')
    .replace(/\n{3,}/g, '\n\n')
}
