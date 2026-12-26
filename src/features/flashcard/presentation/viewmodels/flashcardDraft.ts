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

// Width of the creation and edition windows when they open: room for two columns
export const FLASHCARD_DIALOG_WIDTH = 1040
