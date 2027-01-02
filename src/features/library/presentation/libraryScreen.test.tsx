import { screen, within } from '@testing-library/react'
import { testChapter, testCourse, testLibraryEntry, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import type { SharedData } from '../../../test/FakeLibraryRepository'
import { renderApp, TEST_USER_ID as U } from '../../../test/renderApp'
import type { LibraryEntry } from '../domain/entities/LibraryEntry'
import { libraryKeywords } from '../domain/usecases/libraryKeywords'
import { arrangeLibraryResults, matchYearPlace } from '../domain/usecases/LibraryUseCases'

const entry = (overrides: Partial<LibraryEntry>): LibraryEntry => {
  const base = testLibraryEntry(overrides)
  return {
    ...base,
    keywords: libraryKeywords([
      base.title,
      base.courseName,
      base.chapterTitle,
      base.school,
      base.promo,
      base.author,
      ...base.teachers,
    ]),
  }
}

const shared: SharedData = {
  entries: [
    {
      ownerId: 'lucie',
      entry: entry({
        id: 'course-sc',
        itemId: 'sc',
        title: 'Semi-conducteurs',
        teachers: ['M. Durand'],
      }),
    },
    {
      ownerId: 'lucie',
      entry: entry({
        id: 'chapter-jn',
        type: 'CHAPTER',
        itemId: 'jn',
        title: 'Jonction PN',
        courseName: 'Semi-conducteurs',
      }),
    },
    {
      ownerId: 'lucie',
      entry: entry({
        id: 'definition-dop',
        type: 'DEFINITION',
        itemId: 'dop',
        title: 'Dopage',
        courseName: 'Semi-conducteurs',
        chapterTitle: 'Jonction PN',
        detail: 'Ajout d’impuretés dans un semi-conducteur.',
      }),
    },
    { ownerId: U, entry: entry({ id: 'course-mine', itemId: 'mine', title: 'Semi mine' }) },
  ],
  courses: [
    {
      id: 'sc',
      name: 'Semi-conducteurs',
      color: -14575885,
      numberedChapters: true,
      chapterSortOrder: 'CREATION',
      teachers: [{ id: 't1', name: 'M. Durand' }],
      chapters: [
        {
          id: 'jn',
          title: 'Jonction PN',
          position: 1,
          teacherIds: ['t1'],
          definitions: [{ id: 'dop', term: 'Dopage', content: 'Ajout d’impuretés.', images: [] }],
          flashcards: [
            {
              id: 'fc',
              question: 'Porteurs du type N ?',
              answer: 'Électrons',
              images: [],
              hint: 'Négatif',
              answerTemplate: '',
            },
          ],
        },
      ],
    },
  ],
}

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
  shared,
}

test('the menu opens the library, which searches the items of others by kind', async () => {
  const { user } = renderApp({ ...base, path: '/accueil' })
  await user.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
  await user.click(screen.getByRole('link', { name: 'Librairie' }))
  expect(screen.getByText(/La recherche porte sur les titres/)).toBeInTheDocument()

  await user.type(
    screen.getByRole('searchbox', { name: 'Rechercher dans la librairie' }),
    'semi{Enter}',
  )
  expect(await screen.findByRole('article', { name: 'Semi-conducteurs' })).toBeInTheDocument()
  // The courses of the user are not in the library for them
  expect(screen.queryByRole('article', { name: 'Semi mine' })).not.toBeInTheDocument()
  const card = screen.getByRole('article', { name: 'Semi-conducteurs' })
  expect(within(card).getByText('Cours · L1 · S1')).toBeInTheDocument()
  expect(within(card).getByText('Lucie')).toBeInTheDocument()

  // Chapters found only through the name of their course are folded
  await user.click(screen.getByRole('radio', { name: 'Chapitre' }))
  expect(await screen.findByRole('article', { name: 'Jonction PN' })).toBeInTheDocument()
  await user.type(screen.getByRole('searchbox'), '{Control>}a{/Control}jonction{Enter}')
  expect(await screen.findByRole('article', { name: 'Jonction PN' })).toBeInTheDocument()
  await user.clear(screen.getByRole('searchbox'))
  await user.type(screen.getByRole('searchbox'), 'zzz{Enter}')
  expect(await screen.findByText('Aucun résultat')).toBeInTheDocument()
})

test('a chapter is copied into a chosen course, then shows as added', async () => {
  const { user, chapterRepository, definitionRepository, flashcardRepository } = renderApp({
    ...base,
    path: '/library',
  })
  await user.click(await screen.findByRole('radio', { name: 'Chapitre' }))
  await user.type(screen.getByRole('searchbox'), 'jonction{Enter}')
  const card = await screen.findByRole('article', { name: 'Jonction PN' })
  await user.click(within(card).getByRole('button', { name: 'Ajouter à un cours' }))
  await user.click(
    within(screen.getByRole('dialog', { name: 'Dans quel cours ?' })).getByRole('button', {
      name: 'Électronique',
    }),
  )

  expect(await screen.findByRole('status')).toHaveTextContent('Ajouté à « Électronique »')
  expect(within(card).getByRole('button', { name: 'Chapitre déjà ajouté' })).toBeDisabled()
  const copy = (await chapterRepository.getChapters(U)).find((it) => it.sourceId === 'jn')
  expect(copy).toMatchObject({
    courseId: 'course-1',
    title: 'Jonction PN',
    teacherIds: [],
  })
  expect((await definitionRepository.getDefinitions(U)).map((it) => it.sourceId)).toContain('dop')
  expect((await flashcardRepository.getFlashcards(U)).map((it) => it.sourceId)).toEqual(['fc'])
  expect((await flashcardRepository.getFlashcards(U))[0]?.hint).toBe('Négatif')

  await user.click(screen.getByRole('button', { name: 'Pas encore ajoutés' }))
  expect(screen.queryByRole('article', { name: 'Jonction PN' })).not.toBeInTheDocument()
})

test('a definition goes into a chosen chapter, and a failure is told', async () => {
  const { user, definitionRepository, libraryRepository } = renderApp({ ...base, path: '/library' })
  await user.click(await screen.findByRole('radio', { name: 'Définition' }))
  await user.type(screen.getByRole('searchbox'), 'dopage{Enter}')
  const card = await screen.findByRole('article', { name: 'Dopage' })
  expect(within(card).getByText('Semi-conducteurs › Jonction PN')).toBeInTheDocument()

  const fake = libraryRepository as unknown as { failNext: boolean }
  fake.failNext = true
  await user.click(within(card).getByRole('button', { name: 'Ajouter à un chapitre' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Diodes' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('La copie a échoué')

  await user.click(within(card).getByRole('button', { name: 'Ajouter à un chapitre' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Diodes' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Ajouté à « Diodes »')
  const copy = (await definitionRepository.getDefinitions(U)).find((it) => it.sourceId === 'dop')
  expect(copy).toMatchObject({ chapterId: 'chapter-1', term: 'Dopage', level: 'NOT_STARTED' })
})

test('a course is copied into the year of its author, then opens', async () => {
  const { user, courseRepository } = renderApp({ ...base, path: '/library' })
  await user.type(await screen.findByRole('searchbox'), 'durand{Enter}')
  await user.click(await screen.findByRole('button', { name: 'Ajouter à mes cours' }))
  const dialog = screen.getByRole('dialog', { name: 'Ajouter à mes cours' })
  expect(
    within(dialog).getByText('« Semi-conducteurs » est rangé en L1 · S1 par son auteur.'),
  ).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))

  // The title of the bar of the course screen (level 1), not the one of the
  // result card, still there for a moment before the page changes
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Semi-conducteurs' }),
  ).toBeInTheDocument()
  expect(await screen.findByRole('article', { name: /Jonction PN/ })).toBeInTheDocument()
  const copy = (await courseRepository.getCourses(U)).find((it) => it.sourceId === 'sc')
  expect(copy).toMatchObject({
    yearId: 'year-1',
    period: 1,
    isPublic: false,
    teachers: [{ id: 't1', name: 'M. Durand' }],
  })
})

test('direct matches come first, the copied ones last, and the year follows the author', () => {
  const results = arrangeLibraryResults(
    shared.entries.map((it) => it.entry),
    'semi',
    {
      courseIds: new Set(['sc']),
      chapterIds: new Set(),
      definitionIds: new Set(),
      flashcardIds: new Set(),
    },
    false,
  )
  expect(results.direct.map((it) => `${it.entry.title}:${it.alreadyAdded}`)).toEqual([
    'Semi mine:false',
    'Semi-conducteurs:true',
  ])
  expect(results.related.map((it) => it.entry.title)).toEqual(['Dopage', 'Jonction PN'])

  const trimesters = testYear({ id: 'y2', periodType: 'TRIMESTER', createdAt: 5 })
  expect(matchYearPlace([testYear(), trimesters], testLibraryEntry({ period: 2 }))).toEqual({
    yearId: 'y2',
    period: 3,
  })
  expect(matchYearPlace([], testLibraryEntry())).toEqual({ yearId: '', period: 1 })
})

test('a chapter is renamed while it is added', async () => {
  const { user, chapterRepository } = renderApp({ ...base, path: '/library' })
  await user.click(await screen.findByRole('radio', { name: 'Chapitre' }))
  await user.type(screen.getByRole('searchbox'), 'jonction{Enter}')
  const card = await screen.findByRole('article', { name: 'Jonction PN' })
  await user.click(within(card).getByRole('button', { name: 'Ajouter à un cours' }))
  const dialog = screen.getByRole('dialog', { name: 'Dans quel cours ?' })
  const title = within(dialog).getByLabelText('Titre du chapitre')
  expect(title).toHaveValue('Jonction PN')
  await user.clear(title)
  await user.type(title, '  La jonction  ')
  await user.click(within(dialog).getByRole('button', { name: 'Électronique' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Ajouté à « Électronique »')
  expect((await chapterRepository.getChapters(U)).find((it) => it.sourceId === 'jn')).toMatchObject(
    { title: 'La jonction' },
  )
})

test('a blank name keeps the original term of a definition', async () => {
  const { user, definitionRepository } = renderApp({ ...base, path: '/library' })
  await user.click(await screen.findByRole('radio', { name: 'Définition' }))
  await user.type(screen.getByRole('searchbox'), 'dopage{Enter}')
  const card = await screen.findByRole('article', { name: 'Dopage' })
  await user.click(within(card).getByRole('button', { name: 'Ajouter à un chapitre' }))
  const target = screen.getByRole('dialog', { name: 'Dans quel chapitre ?' })
  await user.clear(within(target).getByLabelText('Terme'))
  await user.click(within(target).getByRole('button', { name: 'Diodes' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Ajouté à « Diodes »')
  const copy = (await definitionRepository.getDefinitions(U)).find((it) => it.sourceId === 'dop')
  expect(copy?.term).toBe('Dopage')
})

test('a course is added under the name typed in the year dialog', async () => {
  const { user, courseRepository } = renderApp({ ...base, path: '/library' })
  await user.type(await screen.findByRole('searchbox'), 'durand{Enter}')
  await user.click(await screen.findByRole('button', { name: 'Ajouter à mes cours' }))
  const dialog = screen.getByRole('dialog', { name: 'Ajouter à mes cours' })
  const name = within(dialog).getByLabelText('Nom du cours')
  await user.clear(name)
  await user.type(name, 'Semi S1')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Semi S1' })).toBeInTheDocument()
  expect((await courseRepository.getCourses(U)).find((it) => it.sourceId === 'sc')?.name).toBe(
    'Semi S1',
  )
})
