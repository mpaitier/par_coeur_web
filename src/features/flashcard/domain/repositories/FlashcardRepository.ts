export interface FlashcardSummary {
  readonly id: string
  readonly chapterId: string
}

export interface FlashcardRepository {
  getFlashcards(userId: string): Promise<readonly FlashcardSummary[]>
  // Deletes the flashcards and their history
  deleteFlashcards(userId: string, ids: ReadonlySet<string>): Promise<void>
}
