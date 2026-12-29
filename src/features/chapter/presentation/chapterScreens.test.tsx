import { screen, within } from '@testing-library/react'
import { todayIso } from '../../../core/utils/dates'
import {
  testChapter,
  testCourse,
  testDeadline,
  testDefinitionText,
  testFlashcardProgress,
  testFlashcardText,
  testProgress,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

const inDays = (days: number): string => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return todayIso(date)
}

const atCourse = (data: Parameters<typeof renderApp>[0] = {}) =>
  renderApp({
    user: testUser(),
    path: '/courses/course-1',
    years: [testYear()],
    courses: [testCourse()],
    ...data,
  })

const titles = () => screen.getAllByRole('heading', { level: 2 }).map((it) => it.textContent)

test('a course card opens the course', async () => {
  const { user } = renderApp({
    user: testUser(),
    path: '/years/year-1/1',
    years: [testYear()],
    courses: [testCourse()],
  })
  await user.click(await screen.findByRole('link', { name: 'Électronique' }))
  expect(await screen.findByText('Aucun chapitre dans ce cours.')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/courses/course-1')
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('heading', { name: 'L1 · S1' })).toBeInTheDocument()
})

test('a new chapter is numbered when the course numbers its chapters', async () => {
  const { user, chapterRepository } = atCourse({
    courses: [testCourse({ numberedChapters: true })],
    chapters: [testChapter()],
  })
  await user.click(await screen.findByRole('button', { name: 'Nouveau chapitre' }))
  await user.type(screen.getByLabelText('Titre du chapitre'), 'Transistors{Enter}')
  expect(await screen.findByRole('heading', { name: '2. Transistors' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '1. Diodes' })).toBeInTheDocument()
  expect(await chapterRepository.getChapters(TEST_USER_ID)).toHaveLength(2)
})

test('the teachers of a new chapter are chosen under its title', async () => {
  const { user, chapterRepository } = atCourse({
    courses: [
      testCourse({
        teachers: [
          { id: 'a', name: 'Mme Curie' },
          { id: 'b', name: 'M. Ohm' },
        ],
      }),
    ],
    chapters: [],
  })
  await user.click(await screen.findByRole('button', { name: 'Nouveau chapitre' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouveau chapitre' })
  const teachers = within(dialog).getByRole('group', { name: 'Profs du chapitre' })
  expect(within(teachers).getByRole('checkbox', { name: 'Mme Curie' })).not.toBeChecked()
  await user.click(within(teachers).getByRole('checkbox', { name: 'M. Ohm' }))
  await user.type(within(dialog).getByLabelText('Titre du chapitre'), 'Transistors{Enter}')

  expect(await screen.findByRole('article', { name: 'Transistors' })).toBeInTheDocument()
  expect((await chapterRepository.getChapters(TEST_USER_ID))[0]?.teacherIds).toEqual(['b'])
})

test('without teachers in the course, a new chapter only asks for its title', async () => {
  const { user } = atCourse()
  await user.click(await screen.findByRole('button', { name: 'Nouveau chapitre' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouveau chapitre' })
  expect(within(dialog).queryByRole('group')).not.toBeInTheDocument()
})

test('a chapter shows its learned definitions and teachers', async () => {
  atCourse({
    courses: [testCourse({ teachers: [{ id: 't', name: 'Mme Curie' }] })],
    chapters: [testChapter({ teacherIds: ['t'] })],
    definitions: [testDefinitionText(), testDefinitionText({ id: 'd2' })],
    progress: [testProgress()],
  })
  const card = await screen.findByRole('article', { name: 'Diodes' })
  expect(within(card).getByText('Appris : 1 / 2 définitions')).toBeInTheDocument()
  expect(within(card).getByText('Profs : Mme Curie')).toBeInTheDocument()
})

test('the chapters can be sorted alphabetically', async () => {
  const { user, courseRepository } = atCourse({
    chapters: [
      testChapter({ id: 'b', title: 'Bobines', createdAt: 1 }),
      testChapter({ id: 'a', title: 'Amplis', createdAt: 2 }),
    ],
  })
  expect(await screen.findByRole('heading', { name: 'Bobines' })).toBeInTheDocument()
  expect(titles()).toEqual(['Bobines', 'Amplis'])
  await user.click(screen.getByRole('button', { name: 'Trier les chapitres' }))
  expect(
    screen.queryByRole('menuitemradio', { name: 'Numéro de chapitre' }),
  ).not.toBeInTheDocument()
  await user.click(screen.getByRole('menuitemradio', { name: 'Ordre alphabétique' }))
  expect(titles()).toEqual(['Amplis', 'Bobines'])
  expect((await courseRepository.getCourses(TEST_USER_ID))[0]?.chapterSortOrder).toBe(
    'ALPHABETICAL',
  )
})

test('sorting by number first lets the user change the order', async () => {
  const { user } = atCourse({
    courses: [testCourse({ numberedChapters: true })],
    chapters: [
      testChapter({ id: 'a', title: 'Amplis', position: 1 }),
      testChapter({ id: 'b', title: 'Bobines', position: 2 }),
    ],
  })
  await user.click(await screen.findByRole('button', { name: 'Trier les chapitres' }))
  await user.click(screen.getByRole('menuitemradio', { name: 'Numéro de chapitre' }))
  const panel = screen.getByRole('region', { name: 'Ordre des chapitres' })
  await user.click(within(panel).getByRole('button', { name: 'Monter Bobines' }))
  await user.click(within(panel).getByRole('button', { name: 'Valider' }))
  expect(await screen.findByRole('heading', { name: '1. Bobines' })).toBeInTheDocument()
  expect(titles()).toEqual(['1. Bobines', '2. Amplis'])
})

test('a chapter is renamed and gets teachers of the course', async () => {
  const { user, chapterRepository } = atCourse({
    courses: [
      testCourse({
        teachers: [
          { id: 't1', name: 'Mme Curie' },
          { id: 't2', name: 'M. Ohm' },
        ],
      }),
    ],
    chapters: [testChapter()],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Diodes' }))
  await user.click(screen.getByRole('menuitem', { name: 'Renommer' }))
  const field = screen.getByLabelText('Titre du chapitre')
  await user.clear(field)
  await user.type(field, 'Diodes et LED{Enter}')
  expect(await screen.findByRole('heading', { name: 'Diodes et LED' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Plus d’actions pour Diodes et LED' }))
  await user.click(screen.getByRole('menuitem', { name: 'Profs' }))
  const dialog = screen.getByRole('dialog', { name: 'Profs de « Diodes et LED »' })
  await user.click(within(dialog).getByLabelText('M. Ohm'))
  await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByText('Profs : M. Ohm')).toBeInTheDocument()
  expect((await chapterRepository.getChapters(TEST_USER_ID))[0]?.teacherIds).toEqual(['t2'])
})

test('a chapter is deleted with its definitions', async () => {
  const { user, definitionRepository } = atCourse({
    chapters: [testChapter()],
    definitions: [testDefinitionText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Diodes' }))
  await user.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
  await user.click(screen.getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Aucun chapitre dans ce cours.')).toBeInTheDocument()
  expect(await definitionRepository.getDefinitions(TEST_USER_ID)).toEqual([])
})

test('the deadline shown highlights the chapters to revise', async () => {
  const { user } = atCourse({
    chapters: [
      testChapter({ id: 'a', title: 'Amplis' }),
      testChapter({ id: 'b', title: 'Bobines' }),
    ],
    deadlines: [
      testDeadline({ id: 'd1', title: 'Partiel', date: inDays(3), chapterIds: ['a'] }),
      testDeadline({ id: 'd2', title: 'Oral', date: inDays(20), chapterIds: ['b'] }),
    ],
  })
  const banner = await screen.findByRole('region', { name: 'Échéances du cours' })
  expect(within(banner).getByText('Prochaine échéance : Partiel')).toBeInTheDocument()
  expect(within(banner).getByText('J-3')).toBeInTheDocument()
  const highlighted = () =>
    screen
      .getAllByRole('article')
      .filter((it) => it.className.includes('highlighted'))
      .map((it) => it.getAttribute('aria-label'))
  expect(highlighted()).toEqual(['Amplis'])
  await user.click(within(banner).getByRole('button', { name: 'Échéance suivante' }))
  expect(within(banner).getByText('Échéance : Oral')).toBeInTheDocument()
  expect(highlighted()).toEqual(['Bobines'])
})

test('a deleted course sends back to the years', async () => {
  atCourse({ path: '/courses/missing' })
  expect(await screen.findByRole('heading', { name: 'L1 · 1 cours' })).toBeInTheDocument()
})

test('the chapters are grouped by teacher, and a folded group stays folded', async () => {
  const course = testCourse({
    teachers: [
      { id: 'curie', name: 'Mme Curie' },
      { id: 'ohm', name: 'M. Ohm' },
    ],
  })
  const chapters = [
    testChapter({ id: 'a', title: 'Radioactivité', teacherIds: ['curie'] }),
    testChapter({ id: 'b', title: 'Résistances', teacherIds: ['ohm', 'curie'] }),
    testChapter({ id: 'c', title: 'Révisions', teacherIds: [] }),
  ]
  const { user } = atCourse({ courses: [course], chapters })

  const curie = await screen.findByRole('region', { name: 'Mme Curie' })
  expect(
    within(curie)
      .getAllByRole('article')
      .map((it) => it.getAttribute('aria-label')),
  ).toEqual(['Radioactivité', 'Résistances'])
  expect(
    within(screen.getByRole('region', { name: 'M. Ohm' })).getByRole('article', {
      name: 'Résistances',
    }),
  ).toBeInTheDocument()
  const none = screen.getByRole('region', { name: 'Sans prof' })
  expect(within(none).getByRole('button', { name: /1 chapitre/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  )

  await user.click(within(curie).getByRole('button', { name: /Mme Curie/ }))
  expect(within(curie).getByRole('button', { name: /Mme Curie/ })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  expect(within(curie).queryByRole('article')).not.toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('folded_teacher_groups') ?? '{}')).toEqual({
    'course-1': ['curie'],
  })
})

test('a course whose chapters have no teacher keeps one list', async () => {
  atCourse({
    courses: [testCourse({ teachers: [{ id: 't', name: 'Mme Curie' }] })],
    chapters: [testChapter()],
  })
  expect(await screen.findByRole('article', { name: 'Diodes' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Sans prof' })).not.toBeInTheDocument()
})

test('a chapter has its badge once every definition and flashcard is learned', async () => {
  const right = [{ result: 'RIGHT' as const, reviewedAt: 1 }]
  atCourse({
    chapters: [
      testChapter({ id: 'all', title: 'Tout su' }),
      testChapter({ id: 'some', title: 'En cours' }),
      testChapter({ id: 'empty', title: 'Vide' }),
    ],
    definitions: [testDefinitionText({ chapterId: 'all' })],
    progress: [testProgress()],
    flashcards: [
      testFlashcardText({ id: 'a', chapterId: 'all' }),
      testFlashcardText({ id: 'b', chapterId: 'some' }),
      testFlashcardText({ id: 'c', chapterId: 'some' }),
      testFlashcardText({ id: 'd', chapterId: 'some' }),
    ],
    flashcardProgress: [
      testFlashcardProgress({ flashcardId: 'a', reviews: right }),
      testFlashcardProgress({ flashcardId: 'b', reviews: right }),
      testFlashcardProgress({ flashcardId: 'c', reviews: [{ result: 'HINT', reviewedAt: 1 }] }),
    ],
  })
  const all = within(await screen.findByRole('article', { name: 'Tout su' }))
  expect(await all.findByText('Appris')).toBeInTheDocument()
  expect(all.getByText('Appris : 1 / 1 définition · 1 / 1 flashcard')).toBeInTheDocument()
  expect(all.getByRole('img', { name: '2 appris' })).toBeInTheDocument()

  const some = within(screen.getByRole('article', { name: 'En cours' }))
  expect(some.queryByText('Appris')).not.toBeInTheDocument()
  expect(
    some.getByRole('img', { name: '1 appris, 1 avec l’indice, 1 à découvrir' }),
  ).toBeInTheDocument()

  // Nothing to learn is not learned
  const empty = within(screen.getByRole('article', { name: 'Vide' }))
  expect(empty.queryByText(/Appris/)).not.toBeInTheDocument()
  expect(empty.queryByRole('img')).not.toBeInTheDocument()
})
