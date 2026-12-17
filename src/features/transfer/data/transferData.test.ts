import { strFromU8, unzipSync } from 'fflate'
import { decodeText } from './files/decodeText'
import { BrowserTransferRepository } from './repositories/BrowserTransferRepository'

const bytes = (blob: Blob) => blob.arrayBuffer().then((it) => new Uint8Array(it))

// Same cases as TextDecodingTest.kt
describe('decodeText', () => {
  test('utf-8 is read as is', () => {
    expect(decodeText(new TextEncoder().encode('Méiose;deux'))).toBe('Méiose;deux')
  })

  test('utf-16 is read when the file starts with its byte order mark', () => {
    const text = 'Méiose\tdeux'
    const utf16 = new Uint8Array(2 + text.length * 2)
    utf16.set([0xff, 0xfe])
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i)
      utf16[2 + i * 2] = code & 0xff
      utf16[3 + i * 2] = code >> 8
    }
    expect(decodeText(utf16)).toBe(text)
  })

  test('an old csv of Excel falls back to windows-1252', () => {
    // "Méiose;deux" in Windows-1252: é is the single byte 0xE9
    const windows1252 = new Uint8Array([
      0x4d, 0xe9, 0x69, 0x6f, 0x73, 0x65, 0x3b, 0x64, 0x65, 0x75, 0x78,
    ])
    expect(decodeText(windows1252)).toBe('Méiose;deux')
  })
})

describe('BrowserTransferRepository', () => {
  const repository = new BrowserTransferRepository()

  test('a CSV starts with a byte order mark for Excel, a text file does not', async () => {
    const csv = await bytes(repository.writeFile({ name: 'a', extension: 'csv', content: 'é;f' }))
    expect([...csv.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const txt = await bytes(repository.writeFile({ name: 'a', extension: 'txt', content: 'é\tf' }))
    expect(new TextDecoder().decode(txt)).toBe('é\tf')
  })

  test('a course is one ZIP with a file per chapter', async () => {
    const zip = await bytes(
      repository.writeArchive([
        { name: '01 - Cellule', extension: 'txt', content: 'a\tb\n' },
        { name: '02 - Division / mitose', extension: 'txt', content: 'c\td\n' },
      ]),
    )
    const files = unzipSync(zip)
    expect(Object.keys(files)).toEqual(['01 - Cellule.txt', '02 - Division _ mitose.txt'])
    expect(strFromU8(files['01 - Cellule.txt']!)).toBe('a\tb\n')
  })

  test('a file too big is refused', async () => {
    const big = new Blob([new Uint8Array(5 * 1024 * 1024 + 1)])
    await expect(repository.readText(big)).rejects.toThrow('File larger than')
    expect(await repository.readText(new Blob(['a;b']))).toBe('a;b')
  })
})
