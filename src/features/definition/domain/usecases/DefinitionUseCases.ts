import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import type { LibraryEntryRepository } from '../../../library/domain/repositories/LibraryEntryRepository'
import type { Definition, NewDefinition } from '../entities/Definition'
import type { DefinitionRepository } from '../repositories/DefinitionRepository'

const collator = new Intl.Collator('fr')

// Definitions of a chapter in alphabetical order, like a glossary
export function definitionsOfChapter(
  definitions: readonly Definition[],
  chapterId: string,
): Definition[] {
  return definitions
    .filter((it) => it.chapterId === chapterId)
    .sort((a, b) => collator.compare(a.term, b.term))
}

// Time of the last exercise, undefined when never practiced
export const lastPracticedAt = (definition: Definition): number | undefined =>
  definition.practiceDates.length === 0 ? undefined : Math.max(...definition.practiceDates)

// Something to reset: a level passed, or an exercise done even if it was failed
export const hasProgress = (definition: Definition): boolean =>
  definition.level !== 'NOT_STARTED' || definition.practiceDates.length > 0

// A new definition is public by default: in the library right away when its
// chapter is. Same as AddDefinitionUseCase.kt. null when the term or the
// content is blank. images are already stored (see PrepareImagesUseCase).
export class AddDefinitionUseCase {
  readonly #repository: DefinitionRepository
  readonly #chapterRepository: ChapterRepository
  readonly #newId: () => string

  constructor(
    repository: DefinitionRepository,
    chapterRepository: ChapterRepository,
    newId: () => string = () => crypto.randomUUID(),
  ) {
    this.#repository = repository
    this.#chapterRepository = chapterRepository
    this.#newId = newId
  }

  async execute(
    userId: string,
    chapterId: string,
    term: string,
    content: string,
    sourceId = '',
    images: readonly ElementImage[] = [],
  ): Promise<Definition | null> {
    const trimmedTerm = term.trim()
    const trimmedContent = content.trim()
    if (trimmedTerm === '' || trimmedContent === '') return null
    const chapters = await this.#chapterRepository.getChapters(userId)
    const definition: NewDefinition = {
      id: this.#newId(),
      chapterId,
      term: trimmedTerm,
      content: trimmedContent,
      isPublic: true,
      isShared: chapters.find((it) => it.id === chapterId)?.isShared === true,
      sourceId,
      images,
      level: 'NOT_STARTED',
      practiceDates: [],
    }
    return this.#repository.addDefinition(userId, definition)
  }
}

// Changes the term and the content; the learning level is kept. images
// (already stored) replaces the images, undefined keeps them. A blank term or
// content changes nothing.
export class UpdateDefinitionUseCase {
  readonly #repository: DefinitionRepository

  constructor(repository: DefinitionRepository) {
    this.#repository = repository
  }

  async execute(
    userId: string,
    id: string,
    term: string,
    content: string,
    images?: readonly ElementImage[],
  ): Promise<boolean> {
    const trimmedTerm = term.trim()
    const trimmedContent = content.trim()
    if (trimmedTerm === '' || trimmedContent === '') return false
    await this.#repository.updateDefinition(userId, id, trimmedTerm, trimmedContent, images)
    return true
  }
}

// Deletes a definition with its progress, and its library entry at once
export class DeleteDefinitionUseCase {
  readonly #repository: DefinitionRepository
  readonly #libraryEntryRepository: LibraryEntryRepository

  constructor(repository: DefinitionRepository, libraryEntryRepository: LibraryEntryRepository) {
    this.#repository = repository
    this.#libraryEntryRepository = libraryEntryRepository
  }

  async execute(userId: string, id: string): Promise<void> {
    await this.#libraryEntryRepository.deleteEntriesOf(userId, new Set([id]))
    await this.#repository.deleteDefinitions(userId, new Set([id]))
  }
}
