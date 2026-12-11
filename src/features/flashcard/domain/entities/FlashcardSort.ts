// Orders offered for the flashcards of a chapter, same values as FlashcardSort.kt:
// QUESTION A to Z, CREATION oldest first, LAST_RESULT wrong first when
// ascending. Never reviewed flashcards always come last by last result.
export const FLASHCARD_SORT_ORDERS = ['QUESTION', 'CREATION', 'LAST_RESULT'] as const
export type FlashcardSortOrder = (typeof FLASHCARD_SORT_ORDERS)[number]

export interface FlashcardSort {
  readonly order: FlashcardSortOrder
  readonly ascending: boolean
}

// Direction used when the order is picked: the most recent first for CREATION
export const defaultAscending = (order: FlashcardSortOrder): boolean => order !== 'CREATION'

export const DEFAULT_FLASHCARD_SORT: FlashcardSort = { order: 'QUESTION', ascending: true }

// Picking the order already used flips it, another order starts in its
// default direction
export const selectFlashcardSort = (
  sort: FlashcardSort,
  order: FlashcardSortOrder,
): FlashcardSort =>
  order === sort.order
    ? { order, ascending: !sort.ascending }
    : { order, ascending: defaultAscending(order) }
