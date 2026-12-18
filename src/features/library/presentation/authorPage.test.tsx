import { screen, within } from '@testing-library/react'
import { testChapter, testCourse, testLibraryEntry, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { FakeLibraryRepository, type SharedData } from '../../../test/FakeLibraryRepository'
import { renderApp, TEST_USER_ID as U } from '../../../test/renderApp'
import type { LibraryEntry } from '../domain/entities/LibraryEntry'
import { getAuthorProfile } from '../domain/usecases/AuthorUseCases'
import { libraryKeywords } from '../domain/usecases/libraryKeywords'

const entry = (overrides: Partial<LibraryEntry>): LibraryEntry => {
  const base = testLibraryEntry(overrides)
  return {
    ...base,
    keywords: libraryKeywords([base.title, base.courseName, base.author, base.school]),
  }
}

const shared: SharedData = {
  entries: [
    {
      ownerId: 'lucie',
      entry: entry({ id: 'course-sc', itemId: 'sc', title: 'Semi-conducteurs' }),
    },
    {
      ownerId: 'lucie',
      entry: entry({ id: 'course-an', itemId: 'an', title: 'Analyse' }),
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
      }),
    },
  ],
  courses: [
    {
      id: 'sc',
      name: 'Semi-conducteurs',
      color: -14575885,
      numberedChapters: true,
      chapterSortOrder: 'CREATION',
      teachers: [],
      chapters: [
        {
          id: 'jn',
          title: 'Jonction PN',
          position: 1,
          teacherIds: [],
          definitions: [
            { id: 'dop', term: 'Dopage', content: 'Ajout d’**impuretés**.', images: [] },
          ],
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

test('the page of a user is built from what they share', async () => {
  const result = await getAuthorProfile(new FakeLibraryRepository(shared), 'lucie')
  expect(result.ok && result.value).toMatchObject({
    username: 'Lucie',
    school: 'ISEN',
    promo: '2026',
    counts: { COURSE: 2, CHAPTER: 1, DEFINITION: 1, FLASHCARD: 0 },
  })
  expect(result.ok && result.value.courses.map((it) => it.title)).toEqual([
    'Analyse',
    'Semi-conducteurs',
  ])
})

test('the menu of a result opens the page of its author, read one level at a time', async () => {
  const { user } = renderApp({ ...base, path: '/library' })
  await user.type(await screen.findByRole('searchbox'), 'semi{Enter}')
  const card = await screen.findByRole('article', { name: 'Semi-conducteurs' })
  await user.click(within(card).getByRole('button', { name: /Plus d’actions/ }))
  await user.click(screen.getByRole('menuitem', { name: 'Voir le profil' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Lucie' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/users/lucie')
  expect(screen.getByText('ISEN · 2026')).toBeInTheDocument()
  expect(screen.getByText('2 cours · 1 chapitre · 1 définition')).toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: 'Semi-conducteurs' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Semi-conducteurs' })).toBeVisible()
  await user.click(await screen.findByRole('link', { name: '1. Jonction PN' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Jonction PN' })).toBeVisible()
  const definition = screen.getByRole('article', { name: 'Dopage' })
  expect(within(definition).getByText('impuretés')).toBeInTheDocument()
  await user.click(screen.getByRole('radio', { name: '1 flashcard' }))
  expect(screen.getByRole('article', { name: 'Porteurs du type N ?' })).toBeInTheDocument()

  // Back goes up one level, then to the library and its last search
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Semi-conducteurs' })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Lucie' })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('article', { name: 'Semi-conducteurs' })).toBeInTheDocument()
  expect(screen.getByRole('searchbox')).toHaveValue('semi')
})

test('a definition read on the page is added to a chapter', async () => {
  const { user, definitionRepository } = renderApp({
    ...base,
    path: '/users/lucie?course=sc&chapter=jn',
  })
  const definition = await screen.findByRole('article', { name: 'Dopage' })
  await user.click(within(definition).getByRole('button', { name: 'Ajouter à un chapitre' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Diodes' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Ajouté à « Diodes »')
  expect(within(definition).getByRole('button', { name: 'Définition déjà ajoutée' })).toBeDisabled()
  const copy = (await definitionRepository.getDefinitions(U)).find((it) => it.sourceId === 'dop')
  expect(copy).toMatchObject({ chapterId: 'chapter-1', term: 'Dopage' })
})

test('a user blocked from their page stays hidden until unblocked', async () => {
  const { user, stores } = renderApp({ ...base, path: '/users/lucie' })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Lucie' }))
  await user.click(screen.getByRole('menuitem', { name: 'Bloquer l’auteur' }))
  await user.click(
    within(screen.getByRole('dialog', { name: 'Bloquer Lucie ?' })).getByRole('button', {
      name: 'Bloquer',
    }),
  )
  expect(await screen.findByText(/Tu as bloqué Lucie/)).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Analyse' })).not.toBeInTheDocument()
  expect(await stores.blocks.getAll(U)).toHaveLength(1)

  await user.click(screen.getByRole('button', { name: 'Débloquer' }))
  expect(await screen.findByRole('link', { name: 'Analyse' })).toBeInTheDocument()
})

test('the user is reported from their page', async () => {
  const { user, stores } = renderApp({ ...base, path: '/users/lucie' })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Lucie' }))
  await user.click(screen.getByRole('menuitem', { name: 'Signaler l’auteur' }))
  const dialog = screen.getByRole('dialog', { name: 'Signaler cet auteur' })
  await user.click(within(dialog).getByRole('radio', { name: 'Publicité ou spam' }))
  await user.click(within(dialog).getByRole('button', { name: 'Signaler' }))
  expect(await screen.findByText('Signalement envoyé, merci.')).toBeInTheDocument()
  expect(await stores.reports.getAll(U)).toEqual([
    expect.objectContaining({ target: 'AUTHOR', reportedUserId: 'lucie', itemId: 'an' }),
  ])
})

test('a course that is no longer shared says so', async () => {
  renderApp({ ...base, path: '/users/lucie?course=an' })
  expect(await screen.findByText('Ce cours n’est plus partagé.')).toBeInTheDocument()
})
