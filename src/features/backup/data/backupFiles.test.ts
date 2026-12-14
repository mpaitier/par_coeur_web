import { strFromU8, unzipSync } from 'fflate'
import { BackupException } from '../domain/entities/AccountBackup'
import { linkedImage, storedImage, testBackup, testFolders } from './backupTestData'
import { BACKUP_JSON_NAME, backupJsonText, buildArchive, safeFileName } from './files/backupArchive'
import { fromBackupModel } from './models/BackupModel'
import { BrowserBackupRepository } from './repositories/BrowserBackupRepository'

// The cases of BackupFilesTest.kt

test('the JSON keeps every field', () => {
  const read = fromBackupModel(JSON.parse(backupJsonText(testBackup)))
  // The storage path is not saved: a read image is only known by its address
  const stored = { ...storedImage, storagePath: '' }
  expect(read).toEqual({
    ...testBackup,
    definitions: testBackup.definitions.map((it) => ({ ...it, images: [stored, linkedImage] })),
    flashcards: testBackup.flashcards.map((it) => ({ ...it, images: [stored] })),
  })
})

test('the JSON starts like the export of the app, indented by 4 spaces', () => {
  expect(backupJsonText(testBackup).split('\n').slice(0, 4)).toEqual([
    '{',
    '    "app": "par-coeur",',
    '    "version": 1,',
    '    "exportedAt": 42,',
  ])
})

test('unknown values take their default', () => {
  const read = fromBackupModel({
    app: 'par-coeur',
    version: 1,
    futureField: true,
    years: [{ id: 'y', level: 'SIXTH', naming: '?' }],
    definitions: [{ id: 'd', chapterId: 'c', term: 't', content: '', level: 'LEVEL_9' }],
    deadlines: [{ id: 'e', courseId: 'c', title: 'x', date: 'demain' }],
  })
  expect(read.years[0]?.level).toBe('FIRST')
  expect(read.years[0]?.naming).toBe('DEGREE')
  expect(read.definitions[0]?.level).toBe('NOT_STARTED')
  expect(read.deadlines).toEqual([])
})

test('a file of another app or of a newer version is refused', () => {
  const errorOf = (json: unknown) => {
    try {
      fromBackupModel(json)
      return null
    } catch (error) {
      return error instanceof BackupException ? error.error : 'OTHER'
    }
  }
  expect(errorOf({ app: 'autre', version: 1 })).toBe('NOT_A_BACKUP')
  expect(errorOf([1, 2])).toBe('NOT_A_BACKUP')
  expect(errorOf({ app: 'par-coeur', version: 2 })).toBe('NEWER_VERSION')
})

test('the ZIP has a folder per place and course and a file per type of data', () => {
  expect(buildArchive(testBackup, testFolders).map((it) => it.path)).toEqual([
    BACKUP_JSON_NAME,
    '3e année · T2/Maths/01 - Limites - définitions.md',
    '3e année · T2/Maths/échéances.md',
    'Sans année/Histoire _ Géo/01 - 1914 - flashcards.md',
    'images/1.jpg',
  ])
})

test('two courses with the same name get different folders', () => {
  const second = {
    ...testBackup,
    chapters: [
      ...testBackup.chapters,
      { ...testBackup.chapters[0]!, id: 'h4', courseId: 'c2', title: 'Suites', position: 0 },
    ],
    definitions: [
      ...testBackup.definitions,
      { ...testBackup.definitions[0]!, id: 'd2', chapterId: 'h4', term: 'Suite', images: [] },
    ],
  }
  const paths = buildArchive(second, testFolders).map((it) => it.path)
  expect(paths).toContain('3e année · T2/Maths/01 - Limites - définitions.md')
  expect(paths).toContain('3e année · T2/Maths (2)/01 - Suites - définitions.md')
})

test('the files point to the images of the ZIP and the JSON knows their path', () => {
  const entries = buildArchive(testBackup, testFolders)
  const text = (path: (it: string) => boolean) => {
    const entry = entries.find((it) => it.kind === 'text' && path(it.path))
    return entry?.kind === 'text' ? entry.content : ''
  }
  const definitions = text((it) => it.endsWith('définitions.md'))
  expect(definitions).toContain('![](../../images/1.jpg)')
  expect(definitions).toContain('![](https://example.com/b.png)')
  expect(definitions).toContain('Niveau 2/4')
  expect(entries.filter((it) => it.kind === 'image')).toEqual([
    { kind: 'image', path: 'images/1.jpg', url: storedImage.url },
  ])
  const json = JSON.parse(text((it) => it === BACKUP_JSON_NAME)) as {
    definitions: { images: { file: string }[] }[]
  }
  expect(json.definitions[0]?.images.map((it) => it.file)).toEqual(['images/1.jpg', ''])

  const file = new Blob(['jpeg'])
  const read = fromBackupModel(json, new Map([['images/1.jpg', file]]))
  expect(read.imageFiles).toEqual(new Map([[storedImage.url, file]]))
})

test('the deadlines file lists the chapters to revise', () => {
  const entry = buildArchive(testBackup, testFolders).find((it) => it.path.endsWith('échéances.md'))
  expect(entry?.kind === 'text' && entry.content).toBe(
    '# Maths : échéances\n\n- 2027-01-15 : Partiel\n  - Limites\n',
  )
})

test('file names are valid everywhere', () => {
  expect(safeFileName('a/b\\c:d')).toBe('a_b_c_d')
  expect(safeFileName(' . ')).toBe('Sans titre')
  expect(safeFileName('x'.repeat(100))).toHaveLength(60)
})

test('the ZIP holds the texts and the downloaded images, and reads back', async () => {
  const asked: string[] = []
  const repository = new BrowserBackupRepository((url) => {
    asked.push(url)
    return Promise.resolve(new Response(new Uint8Array([1, 2, 3])))
  })
  const zip = await repository.writeZip(testBackup, testFolders)
  const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
  expect(asked).toEqual([storedImage.url])
  expect(Object.keys(files)).toContain('3e année · T2/Maths/01 - Limites - définitions.md')
  expect([...(files['images/1.jpg'] ?? [])]).toEqual([1, 2, 3])
  expect(strFromU8(files[BACKUP_JSON_NAME] ?? new Uint8Array())).toContain('"app": "par-coeur"')

  const read = await repository.read(zip)
  expect(read.courses.map((it) => it.name)).toEqual(['Maths', 'Maths', 'Histoire / Géo'])
  expect([...read.imageFiles.keys()]).toEqual([storedImage.url])
})

test('an image gone from the server is left out, a network failure stops the ZIP', async () => {
  const gone = new BrowserBackupRepository(() => Promise.resolve(new Response('', { status: 404 })))
  const zip = await gone.writeZip(testBackup, testFolders)
  expect(Object.keys(unzipSync(new Uint8Array(await zip.arrayBuffer())))).not.toContain(
    'images/1.jpg',
  )
  const offline = new BrowserBackupRepository(() => Promise.reject(new Error('offline')))
  await expect(offline.writeZip(testBackup, testFolders)).rejects.toMatchObject({
    error: 'NETWORK',
  })
})

test('a JSON alone reads back, something else is not a backup', async () => {
  const repository = new BrowserBackupRepository()
  const json = await repository.writeJson(testBackup)
  expect((await repository.read(json)).definitions[0]?.term).toBe('Limite')
  await expect(repository.read(new Blob(['pas du json']))).rejects.toMatchObject({
    error: 'NOT_A_BACKUP',
  })
})
