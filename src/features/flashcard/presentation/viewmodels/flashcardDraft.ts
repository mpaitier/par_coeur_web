import type { FlashcardExtras } from '../../domain/entities/Flashcard'

// What the creation and the edition of a flashcard write
export interface FlashcardDraft extends FlashcardExtras {
  readonly question: string
  readonly answer: string
}

export const EMPTY_DRAFT: FlashcardDraft = {
  question: '',
  answer: '',
  hint: '',
  answerTemplate: '',
}
