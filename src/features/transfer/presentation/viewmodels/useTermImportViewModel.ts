import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import { chapterNumbers, chapterTitle } from '../../../chapter/domain/usecases/ChapterOrder'
import type { Course } from '../../../course/domain/entities/Course'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type {
  DuplicatePolicy,
  ExistingTerm,
  ParsedTerm,
  ParsedTermList,
  SkippedLine,
  TermImportPlan,
  TermImportResult,
  TermSeparator,
  TransferKind,
} from '../../domain/entities/TermList'
import { isEmptyPlan } from '../../domain/entities/TermList'
import { parseTermList } from '../../domain/usecases/parseTermList'
import { planTermImport, termDuplicates } from '../../domain/usecases/planTermImport'
import { ImportTermsUseCase } from '../../domain/usecases/TransferUseCases'

// INPUT: the text is typed, pasted or read from a file. PREVIEW: the entries
// read from it, to check before importing.
export type ImportStep = 'INPUT' | 'PREVIEW' | 'DONE'

// FILE: the picked file could not be read. NOTHING_FOUND: the text gives no
// entry.
export type ImportError = 'FILE' | 'NOTHING_FOUND'

// The options that change how the text is read
interface ReadOptions {
  // null: found in the text
  readonly separator: TermSeparator | null
  // Separators typed by the user, used instead of separator when custom is true
  readonly custom: boolean
  readonly customTerm: string
  readonly customRow: string
  readonly joinLooseLines: boolean
}

const FIRST_OPTIONS: ReadOptions = {
  separator: null,
  custom: false,
  customTerm: '',
  customRow: '',
  joinLooseLines: false,
}

// One entry of the preview. duplicate: its term is already in the chapter or
// higher in the list.
export interface ImportRow {
  readonly index: number
  readonly term: ParsedTerm
  readonly checked: boolean
  readonly duplicate: boolean
}

export interface TermImportUiState {
  // null while loading; undefined when the chapter no longer exists
  readonly chapter: Chapter | null | undefined
  readonly chapterLabel: string
  readonly course: Course | undefined
  readonly text: string
  readonly options: ReadOptions
  // The separator really used: the chosen one or the one found
  readonly usedSeparator: TermSeparator | null
  readonly kind: TransferKind
  readonly policy: DuplicatePolicy
  readonly step: ImportStep
  readonly rows: readonly ImportRow[]
  readonly skipped: readonly SkippedLine[]
  readonly duplicateCount: number
  readonly plan: TermImportPlan
  readonly reading: boolean
  readonly importing: boolean
  readonly result: TermImportResult | null
  readonly error: ImportError | null
}

const read = (text: string, options: ReadOptions): ParsedTermList =>
  parseTermList(text, {
    separator: options.separator,
    joinLooseLines: options.joinLooseLines,
    custom: options.custom ? { term: options.customTerm, row: options.customRow } : null,
  })

const existingTerms = (
  kind: TransferKind,
  chapterId: string,
  definitions: readonly Definition[],
  flashcards: readonly Flashcard[],
): ExistingTerm[] =>
  kind === 'DEFINITIONS'
    ? definitions
        .filter((it) => it.chapterId === chapterId)
        .map((it) => ({ id: it.id, term: it.term, content: it.content }))
    : flashcards
        .filter((it) => it.chapterId === chapterId)
        .map((it) => ({ id: it.id, term: it.question, content: it.answer }))

// A list pasted or read from a file, added to a chapter after a preview, like
// TermImportViewModel.kt. The text is read again each time an option of the
// preview changes; the unchecked entries are then forgotten.
export function useTermImportViewModel(
  userId: string,
  chapterId: string,
  initialKind: TransferKind,
) {
  const {
    courseRepository,
    chapterRepository,
    definitionRepository,
    flashcardRepository,
    transferRepository,
  } = useAppContainer()
  const importTerms = useMemo(
    () => new ImportTermsUseCase(definitionRepository, flashcardRepository, chapterRepository),
    [definitionRepository, flashcardRepository, chapterRepository],
  )
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null)
  const [definitions, setDefinitions] = useState<readonly Definition[]>([])
  const [flashcards, setFlashcards] = useState<readonly Flashcard[]>([])

  const [text, setTextValue] = useState('')
  const [options, setOptions] = useState<ReadOptions>(FIRST_OPTIONS)
  const [kind, setKind] = useState<TransferKind>(initialKind)
  const [policy, setPolicy] = useState<DuplicatePolicy>('SKIP')
  const [step, setStep] = useState<ImportStep>('INPUT')
  // Indexes in parsed.terms of the entries unchecked by the user
  const [excluded, setExcluded] = useState<ReadonlySet<number>>(new Set())
  const [reading, setReading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<TermImportResult | null>(null)
  const [error, setError] = useState<ImportError | null>(null)

  useEffect(() => courseRepository.observeCourses(userId, setCourses), [courseRepository, userId])
  useEffect(
    () => chapterRepository.observeChapters(userId, setChapters),
    [chapterRepository, userId],
  )
  useEffect(
    () => definitionRepository.observeDefinitions(userId, setDefinitions),
    [definitionRepository, userId],
  )
  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )

  // Read only for the preview
  const parsed = useMemo(
    () => (step === 'PREVIEW' ? read(text, options) : null),
    [step, text, options],
  )

  const state = useMemo((): TermImportUiState => {
    const chapter = chapters === null ? null : chapters.find((it) => it.id === chapterId)
    const course = chapter ? courses?.find((it) => it.id === chapter.courseId) : undefined
    const number =
      chapter && course?.numberedChapters && chapters
        ? chapterNumbers(chapters.filter((it) => it.courseId === course.id)).get(chapter.id)
        : undefined
    const existing = existingTerms(kind, chapterId, definitions, flashcards)
    const terms = parsed?.terms ?? []
    const checked = terms.map((_, index) => index).filter((index) => !excluded.has(index))
    const entries = checked.map((index) => terms[index]!.entry)
    // Duplicates among the checked entries, as indexes of the whole list
    const duplicates = new Set(
      [...termDuplicates(entries, existing)].map((index) => checked[index]!),
    )
    return {
      chapter,
      chapterLabel: chapter ? chapterTitle(chapter, number) : '',
      course,
      text,
      options,
      usedSeparator: parsed?.separator ?? null,
      kind,
      policy,
      step,
      rows: terms.map((term, index) => ({
        index,
        term,
        checked: !excluded.has(index),
        duplicate: duplicates.has(index),
      })),
      skipped: parsed?.skipped ?? [],
      duplicateCount: duplicates.size,
      plan: planTermImport(entries, existing, policy),
      reading,
      importing,
      result,
      error,
    }
  }, [
    chapters,
    courses,
    chapterId,
    kind,
    definitions,
    flashcards,
    parsed,
    excluded,
    text,
    options,
    policy,
    step,
    reading,
    importing,
    result,
    error,
  ])

  // Reads the text and shows what it gives
  const showPreview = (value: string = text) => {
    const found = read(value, options)
    if (found.terms.length === 0 && found.skipped.length === 0) {
      setError('NOTHING_FOUND')
      return
    }
    setExcluded(new Set())
    setError(null)
    setStep('PREVIEW')
  }

  // The options of the preview read the text again: the checked entries are reset
  const changeOptions = (change: Partial<ReadOptions>) => {
    setOptions((current) => ({ ...current, ...change }))
    setExcluded(new Set())
  }

  return {
    state,
    setText: (value: string) => {
      setTextValue(value)
      setError(null)
    },
    pickFile: async (file: Blob) => {
      if (reading) return
      setReading(true)
      setError(null)
      try {
        const value = await transferRepository.readText(file)
        setTextValue(value)
        setReading(false)
        showPreview(value)
      } catch {
        setReading(false)
        setError('FILE')
      }
    },
    showPreview: () => showPreview(),
    // Back to the text, to correct it
    editText: () => {
      setStep('INPUT')
      setExcluded(new Set())
    },
    setSeparator: (separator: TermSeparator | null) => changeOptions({ separator, custom: false }),
    // The last option of the separators: the user types them
    useCustomSeparators: () => changeOptions({ custom: true }),
    setCustomTerm: (customTerm: string) => changeOptions({ customTerm }),
    setCustomRow: (customRow: string) => changeOptions({ customRow }),
    setJoinLooseLines: (joinLooseLines: boolean) => changeOptions({ joinLooseLines }),
    setKind,
    setPolicy,
    toggleRow: (index: number) =>
      setExcluded((current) => {
        const next = new Set(current)
        if (!next.delete(index)) next.add(index)
        return next
      }),
    // Checks every entry, or unchecks them all when they already are
    toggleAll: () =>
      setExcluded((current) =>
        current.size === 0 ? new Set(state.rows.map((it) => it.index)) : new Set(),
      ),
    importList: async () => {
      if (importing || isEmptyPlan(state.plan)) return
      setImporting(true)
      // The writes go on even if the screen is left meanwhile
      const done = await importTerms.execute(userId, chapterId, state.kind, state.plan)
      setImporting(false)
      setResult(done)
      setStep('DONE')
    },
    // A new list in the same chapter, with the same choices
    restart: () => {
      setTextValue('')
      setExcluded(new Set())
      setResult(null)
      setError(null)
      setStep('INPUT')
    },
  }
}
