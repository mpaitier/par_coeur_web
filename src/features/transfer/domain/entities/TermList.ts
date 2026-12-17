// The lists read by the import and written by the export, same entities as
// TermList.kt on Android

// One line of an imported or exported list: a term and its definition, or a
// question and its answer
export interface TermEntry {
  readonly term: string
  readonly content: string
}

// Character between the term and the definition on a line, in the order the
// detection tries them
export const TERM_SEPARATORS = ['TAB', 'SEMICOLON', 'COLON', 'COMMA'] as const
export type TermSeparator = (typeof TERM_SEPARATORS)[number]

export const SEPARATOR_CHARS: Record<TermSeparator, string> = {
  TAB: '\t',
  SEMICOLON: ';',
  COLON: ':',
  COMMA: ',',
}

// Separators typed by the user, of any length, like the custom ones of the
// export of Quizlet. An empty row separator means a line break.
export interface CustomSeparators {
  readonly term: string
  readonly row: string
}

// What a list fills in a chapter: definitions (term, text) or flashcards
// (question, answer)
export const TRANSFER_KINDS = ['DEFINITIONS', 'FLASHCARDS'] as const
export type TransferKind = (typeof TRANSFER_KINDS)[number]

// What to do with a term already in the chapter, or twice in the list
export const DUPLICATE_POLICIES = ['SKIP', 'REPLACE', 'KEEP_BOTH'] as const
export type DuplicatePolicy = (typeof DUPLICATE_POLICIES)[number]

// An entry read from the text. line is the number of the line where it
// starts, from 1.
export interface ParsedTerm {
  readonly line: number
  readonly entry: TermEntry
}

export type SkipReason = 'NO_SEPARATOR' | 'EMPTY_TERM' | 'EMPTY_CONTENT'

// A line that gives no entry, as it was written, to show in the preview
export interface SkippedLine {
  readonly line: number
  readonly text: string
  readonly reason: SkipReason
}

// separator is the one used to read the text: chosen by the user, named by an
// Anki header or found in the text; null with custom separators
export interface ParsedTermList {
  readonly separator: TermSeparator | null
  readonly terms: readonly ParsedTerm[]
  readonly skipped: readonly SkippedLine[]
}

// A definition or a flashcard already in the chapter
export interface ExistingTerm {
  readonly id: string
  readonly term: string
  readonly content: string
}

// New content of an existing element; its term keeps the spelling of the
// chapter
export interface TermReplacement {
  readonly id: string
  readonly term: string
  readonly content: string
}

// What an import will do. ignored counts the entries left out as duplicates.
export interface TermImportPlan {
  readonly additions: readonly TermEntry[]
  readonly replacements: readonly TermReplacement[]
  readonly ignored: number
}

export const isEmptyPlan = (plan: TermImportPlan): boolean =>
  plan.additions.length === 0 && plan.replacements.length === 0

export interface TermImportResult {
  readonly added: number
  readonly replaced: number
}

// CSV with semicolons opens in Excel and LibreOffice; text with tabs is what
// Quizlet and Anki import and export
export const EXPORT_FORMATS = ['CSV', 'TEXT'] as const
export type ExportFormat = (typeof EXPORT_FORMATS)[number]

export const EXPORT_FORMAT_SEPARATORS: Record<ExportFormat, TermSeparator> = {
  CSV: 'SEMICOLON',
  TEXT: 'TAB',
}

export const EXPORT_FORMAT_EXTENSIONS: Record<ExportFormat, string> = {
  CSV: 'csv',
  TEXT: 'txt',
}

// A file to download: its name without extension, and its text
export interface ExportFile {
  readonly name: string
  readonly extension: string
  readonly content: string
}

// The files of a course, one per chapter, downloaded in one archive
export interface CourseExport {
  readonly name: string
  readonly files: readonly ExportFile[]
}
