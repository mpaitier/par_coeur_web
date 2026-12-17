import {
  EXPORT_FORMAT_SEPARATORS,
  SEPARATOR_CHARS,
  type ExportFormat,
  type TermEntry,
} from '../entities/TermList'

const QUOTE = '"'

// Writes one entry per line, "term<separator>definition", in the format read
// back by parseTermList. A field holding the separator, a quote, a line break
// or spaces at its ends goes between quotes, its quotes doubled, like in a
// CSV. The CSV ends its lines with CRLF for Excel. The Markdown is kept. Same
// as FormatTermListUseCase.kt.
export function formatTermList(entries: readonly TermEntry[], format: ExportFormat): string {
  const separator = SEPARATOR_CHARS[EXPORT_FORMAT_SEPARATORS[format]]
  const lineEnd = format === 'CSV' ? '\r\n' : '\n'
  return entries
    .map((entry) => field(entry.term, separator) + separator + field(entry.content, separator))
    .map((line) => line + lineEnd)
    .join('')
}

function field(value: string, separator: string): string {
  const needsQuotes =
    value !== value.trim() || [...value].some((it) => it === separator || '"\n\r'.includes(it))
  return needsQuotes ? QUOTE + value.replaceAll(QUOTE, QUOTE + QUOTE) + QUOTE : value
}
