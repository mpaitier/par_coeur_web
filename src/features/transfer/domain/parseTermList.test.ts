import {
  EXPORT_FORMATS,
  type CustomSeparators,
  type TermEntry,
  type TermSeparator,
} from './entities/TermList'
import { formatTermList } from './usecases/formatTermList'
import { parseTermList } from './usecases/parseTermList'

// Same cases as ParseTermListUseCaseTest.kt
const entries = (
  text: string,
  separator: TermSeparator | null = null,
  join = false,
  custom: CustomSeparators | null = null,
): TermEntry[] =>
  parseTermList(text, { separator, joinLooseLines: join, custom }).terms.map((it) => it.entry)

test('one term per line, cut at the first separator only', () => {
  const result = parseTermList(
    'Mitose : division cellulaire\nMéiose : deux divisions : les gamètes\n',
  )

  expect(result.separator).toBe('COLON')
  expect(result.terms).toEqual([
    { line: 1, entry: { term: 'Mitose', content: 'division cellulaire' } },
    { line: 2, entry: { term: 'Méiose', content: 'deux divisions : les gamètes' } },
  ])
})

test('the separator found on most lines wins, tab first', () => {
  expect(parseTermList('a\tb : c\nd\te').separator).toBe('TAB')
  expect(parseTermList('a;b, c\nd;e\nf;g').separator).toBe('SEMICOLON')
  expect(parseTermList('a,b\nc,d\ne : f').separator).toBe('COMMA')
})

test('the separator asked for is used even if another one is more frequent', () => {
  expect(entries('a;b:c', 'COLON')).toEqual([{ term: 'a;b', content: 'c' }])
})

test('quoted fields hold separators, line breaks and doubled quotes', () => {
  const result = parseTermList('a;"un; deux\ntrois"\n"""Cogito"" ; dit-il";ok\nb;c')

  expect(result.terms).toEqual([
    { line: 1, entry: { term: 'a', content: 'un; deux\ntrois' } },
    { line: 3, entry: { term: '"Cogito" ; dit-il', content: 'ok' } },
    { line: 4, entry: { term: 'b', content: 'c' } },
  ])
})

test('quotes that do not surround a whole field are kept', () => {
  expect(entries('Terme : "Citation" et suite')).toEqual([
    { term: 'Terme', content: '"Citation" et suite' },
  ])
  expect(entries('a;"pas fermé\nb;c')).toEqual([
    { term: 'a', content: '"pas fermé' },
    { term: 'b', content: 'c' },
  ])
})

test('lines without term, definition or separator are skipped with their number', () => {
  const result = parseTermList('a;b\n\nseule\n;sans terme\nsans définition;\nc;d')

  expect(result.terms.map((it) => it.entry)).toEqual([
    { term: 'a', content: 'b' },
    { term: 'c', content: 'd' },
  ])
  expect(result.skipped).toEqual([
    { line: 3, text: 'seule', reason: 'NO_SEPARATOR' },
    { line: 4, text: ';sans terme', reason: 'EMPTY_TERM' },
    { line: 5, text: 'sans définition;', reason: 'EMPTY_CONTENT' },
  ])
})

test('loose lines can continue the definition above them', () => {
  const text = 'terme\tdébut\nsuite\n\nautre paragraphe\nx\ty'

  expect(entries(text, null, true)).toEqual([
    { term: 'terme', content: 'début\nsuite\n\nautre paragraphe' },
    { term: 'x', content: 'y' },
  ])
  expect(entries(text)).toEqual([
    { term: 'terme', content: 'début' },
    { term: 'x', content: 'y' },
  ])
})

test('a loose line at the top is still skipped', () => {
  const result = parseTermList('Titre\na;b', { joinLooseLines: true })

  expect(result.skipped).toEqual([{ line: 1, text: 'Titre', reason: 'NO_SEPARATOR' }])
})

test('windows line ends and the byte order mark are ignored', () => {
  expect(entries('\uFEFFa;b\r\nc;d\r\n')).toEqual([
    { term: 'a', content: 'b' },
    { term: 'c', content: 'd' },
  ])
})

test('the header of an Anki export is read', () => {
  const text =
    '#separator:tab\n#html:true\n#tags column:3\n' +
    'chat\t<b>cat</b><br>le félin&nbsp;&amp; co\ttag1\n' +
    'chien\t<i>dog</i>\n'
  const result = parseTermList(text)

  expect(result.separator).toBe('TAB')
  expect(result.terms).toEqual([
    { line: 4, entry: { term: 'chat', content: '**cat**\nle félin & co' } },
    { line: 5, entry: { term: 'chien', content: '_dog_' } },
  ])
})

test('the columns named by Anki are left out', () => {
  const text = '#separator:semicolon\n#notetype column:1\n#deck column:2\nBasique;Bio;ADN;molécule'

  expect(entries(text)).toEqual([{ term: 'ADN', content: 'molécule' }])
})

test('a term starting with a hash is not a header', () => {
  expect(entries('#Mitose: division')).toEqual([{ term: '#Mitose', content: 'division' }])
})

test('custom separators cut the elements first, then at the first term separator', () => {
  const text =
    'Os coxal ?---Ilion\nIschion\nPubis;Fémur ?---Os long --- et solide;' +
    '\nTibia ?---Os de la jambe;Sans séparateur;'
  const result = parseTermList(text, { custom: { term: '---', row: ';' } })

  expect(result.separator).toBeNull()
  expect(result.terms).toEqual([
    { line: 1, entry: { term: 'Os coxal ?', content: 'Ilion\nIschion\nPubis' } },
    { line: 3, entry: { term: 'Fémur ?', content: 'Os long --- et solide' } },
    { line: 4, entry: { term: 'Tibia ?', content: 'Os de la jambe' } },
  ])
  expect(result.skipped).toEqual([{ line: 4, text: 'Sans séparateur', reason: 'NO_SEPARATOR' }])
})

test('without a row separator, custom separators cut at line breaks', () => {
  const custom = { term: ' = ', row: '' }

  expect(entries('ADN = molécule\nARN = copie\nsuite', null, true, custom)).toEqual([
    { term: 'ADN', content: 'molécule' },
    { term: 'ARN', content: 'copie\nsuite' },
  ])
})

test('an exported list is read back as it was', () => {
  const list = [
    { term: 'Mitose', content: 'Division en **deux** cellules' },
    { term: 'Citation', content: '"Je pense" ; donc\n- je suis\n- moi\tseul' },
    { term: 'Clé : valeur', content: 'a, b' },
  ]

  for (const format of EXPORT_FORMATS) {
    expect(entries(formatTermList(list, format))).toEqual(list)
  }
})
