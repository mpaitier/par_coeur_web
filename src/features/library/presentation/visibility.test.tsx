import { screen, within } from '@testing-library/react'
import {
  testChapter,
  testCourse,
  testDefinitionText,
  testFlashcardText,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { createTestRepositories, renderApp, TEST_USER_ID as U } from '../../../test/renderApp'
import {
  SetChapterVisibilityUseCase,
  SetCourseVisibilityUseCase,
  SetDefinitionVisibilityUseCase,
} from '../domain/usecases/VisibilityUseCases'

const data = () => ({
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter(), testChapter({ id: 'kept', title: 'Privé', isPublic: false })],
  definitions: [
    testDefinitionText(),
    testDefinitionText({ id: 'secret', isPublic: false }),
    testDefinitionText({ id: 'in-kept', chapterId: 'kept' }),
  ],
  flashcards: [testFlashcardText()],
})

const shared = async (repositories: ReturnType<typeof createTestRepositories>) => {
  const [chapters, definitions, flashcards] = await Promise.all([
    repositories.chapterRepository.getChapters(U),
    repositories.definitionRepository.getDefinitions(U),
    repositories.flashcardRepository.getFlashcards(U),
  ])
  return [...chapters, ...definitions, ...flashcards].filter((it) => it.isShared).map((it) => it.id)
}

test('a public course shares what is not private, and a private one takes everything out', async () => {
  const repositories = createTestRepositories(data())
  const setCourse = new SetCourseVisibilityUseCase(repositories)
  await setCourse.execute(U, 'course-1', true)
  expect((await repositories.courseRepository.getCourses(U))[0]?.isPublic).toBe(true)
  expect(await shared(repositories)).toEqual(['chapter-1', 'definition-1', 'flashcard-1'])

  await setCourse.execute(U, 'course-1', false)
  expect(await shared(repositories)).toEqual([])
  // Each item keeps its own choice
  const definitions = await repositories.definitionRepository.getDefinitions(U)
  expect(definitions.find((it) => it.id === 'secret')?.isPublic).toBe(false)
})

test('a chapter or a definition is only shared inside a shared parent', async () => {
  const repositories = createTestRepositories(data())
  await new SetChapterVisibilityUseCase(repositories).execute(U, 'kept', true)
  expect(await shared(repositories)).toEqual([])

  await new SetCourseVisibilityUseCase(repositories).execute(U, 'course-1', true)
  expect(await shared(repositories)).toContain('in-kept')
  await new SetChapterVisibilityUseCase(repositories).execute(U, 'kept', false)
  expect(await shared(repositories)).not.toContain('in-kept')

  await new SetDefinitionVisibilityUseCase(repositories).execute(U, 'secret', true)
  expect(await shared(repositories)).toContain('secret')
})

test('sharing a course asks first, and the cards show where things are', async () => {
  const { user, courseRepository } = renderApp({
    user: testUser(),
    path: '/years/year-1/1',
    ...data(),
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Électronique' }))
  await user.click(screen.getByRole('menuitem', { name: 'Rendre public' }))
  const dialog = screen.getByRole('dialog', { name: 'Partager ce cours ?' })
  await user.click(within(dialog).getByRole('button', { name: 'Rendre public' }))
  const card = await screen.findByRole('article', { name: /Électronique/ })
  expect(await within(card).findByText('Dans la librairie')).toBeInTheDocument()
  expect((await courseRepository.getCourses(U))[0]?.isPublic).toBe(true)

  await user.click(within(card).getByRole('button', { name: 'Plus d’actions pour Électronique' }))
  await user.click(screen.getByRole('menuitem', { name: 'Rendre privé' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await within(card).findByText('Privé')).toBeInTheDocument()
})

test('a definition is made private from its page', async () => {
  const { user, definitionRepository } = renderApp({
    user: testUser(),
    path: '/definitions/definition-1',
    ...data(),
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions' }))
  await user.click(screen.getByRole('menuitem', { name: 'Rendre privé' }))
  expect(await screen.findByText('Privé')).toBeInTheDocument()
  const [definition] = await definitionRepository.getDefinitions(U)
  expect(definition?.isPublic).toBe(false)
})
