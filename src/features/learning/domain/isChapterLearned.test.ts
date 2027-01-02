import {
  testDefinitionText,
  testFlashcardProgress,
  testFlashcardText,
  testProgress,
} from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import type { FlashcardResult } from '../../flashcard/domain/entities/Flashcard'
import { IsChapterLearnedUseCase } from './usecases/IsChapterLearnedUseCase'

const withData = (data: Parameters<typeof createTestRepositories>[0]) => {
  const { definitionRepository, flashcardRepository } = createTestRepositories(data)
  return new IsChapterLearnedUseCase(definitionRepository, flashcardRepository)
}

test('both the definitions and the flashcards have to be learned', async () => {
  const withResult = (result: FlashcardResult) =>
    withData({
      definitions: [
        testDefinitionText(),
        // Another chapter does not count
        testDefinitionText({ id: 'other', chapterId: 'other' }),
      ],
      progress: [testProgress({ level: 'LEVEL_4' })],
      flashcards: [testFlashcardText()],
      flashcardProgress: [testFlashcardProgress({ reviews: [{ result, reviewedAt: 1 }] })],
    }).execute(U, 'chapter-1')
  expect(await withResult('WRONG')).toBe(false)
  expect(await withResult('HINT')).toBe(false)
  expect(await withResult('RIGHT')).toBe(true)
})

test('a chapter with definitions only can be learned, an empty one cannot', async () => {
  const isChapterLearned = withData({
    definitions: [testDefinitionText()],
    progress: [testProgress({ level: 'LEVEL_4' })],
  })
  expect(await isChapterLearned.execute(U, 'chapter-1')).toBe(true)
  expect(await isChapterLearned.execute(U, 'empty')).toBe(false)
})
