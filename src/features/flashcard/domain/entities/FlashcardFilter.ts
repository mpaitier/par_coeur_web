import type { FlashcardStatus } from './Flashcard'

// Flashcards kept by the exercise: those whose status is chosen, in the
// chosen chapters. chapterIds is null when there is nothing to choose,
// inside a chapter for instance.
export interface FlashcardFilter {
  readonly statuses: ReadonlySet<FlashcardStatus>
  readonly chapterIds: ReadonlySet<string> | null
}
