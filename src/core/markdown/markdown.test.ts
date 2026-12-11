import { markdownToPlainText, parseInlines, parseMarkdown } from './markdown'
import { applyMarkdownAction, continueMarkdownList, type MarkdownEdit } from './markdownEditing'

// Same cases as MarkdownTest.kt and MarkdownEditingTest.kt: both sides must
// read the Markdown and give the plain text the same way
const text = (value: string) => ({ type: 'TEXT', value }) as const
const edit = (value: string, start: number, end: number = start): MarkdownEdit => ({
  text: value,
  start,
  end,
})

describe('reading', () => {
  test('bold, italic, strikethrough and code', () => {
    expect(parseInlines('a **b** _c_ ~~d~~ `e`')).toEqual([
      text('a '),
      { type: 'BOLD', children: [text('b')] },
      text(' '),
      { type: 'ITALIC', children: [text('c')] },
      text(' '),
      { type: 'STRIKETHROUGH', children: [text('d')] },
      text(' '),
      { type: 'CODE', value: 'e' },
    ])
  })

  test('lone stars, spaced stars and underscores inside words stay text', () => {
    expect(parseInlines('2 * 3 * 4')).toEqual([text('2 * 3 * 4')])
    expect(parseInlines('snake_case_name')).toEqual([text('snake_case_name')])
    expect(parseInlines('**')).toEqual([text('**')])
  })

  test('italic around bold', () => {
    expect(parseInlines('*a **b** c*')).toEqual([
      {
        type: 'ITALIC',
        children: [text('a '), { type: 'BOLD', children: [text('b')] }, text(' c')],
      },
    ])
  })

  test('links with a known scheme only', () => {
    expect(parseInlines('[site](https://example.com)')).toEqual([
      { type: 'LINK', children: [text('site')], url: 'https://example.com' },
    ])
    expect(parseInlines('[site](page)')).toEqual([text('site')])
  })

  test('escaped markers stay as text', () => {
    expect(parseInlines('\\*a\\*')).toEqual([text('*a*')])
  })

  test('the blocks', () => {
    const markdown = [
      '### Title',
      'First line',
      'second line',
      '',
      '> quoted',
      '- one',
      '- [x] done',
      '2. two',
      '---',
      '```',
      'code *raw*',
      '```',
    ].join('\n')
    expect(parseMarkdown(markdown)).toEqual([
      { type: 'HEADING', level: 3, inlines: [text('Title')] },
      { type: 'PARAGRAPH', inlines: [text('First line\nsecond line')] },
      { type: 'QUOTE', blocks: [{ type: 'PARAGRAPH', inlines: [text('quoted')] }] },
      {
        type: 'LIST_ITEM',
        kind: 'BULLET',
        inlines: [text('one')],
        depth: 0,
        marker: '',
        checked: false,
      },
      {
        type: 'LIST_ITEM',
        kind: 'TASK',
        inlines: [text('done')],
        depth: 0,
        marker: '',
        checked: true,
      },
      {
        type: 'LIST_ITEM',
        kind: 'NUMBERED',
        inlines: [text('two')],
        depth: 0,
        marker: '2.',
        checked: false,
      },
      { type: 'RULE' },
      { type: 'CODE_BLOCK', code: 'code *raw*' },
    ])
  })

  test('a hash inside a word is not a heading', () => {
    expect(parseMarkdown('#hashtag')).toEqual([{ type: 'PARAGRAPH', inlines: [text('#hashtag')] }])
    expect(parseMarkdown('# C#')).toEqual([{ type: 'HEADING', level: 1, inlines: [text('C#')] }])
  })

  test('nested list items get a depth', () => {
    expect(parseMarkdown('- a\n  - b')[1]).toMatchObject({ depth: 1 })
  })
})

describe('plain text', () => {
  test('drops the markdown and keeps the lines', () => {
    const markdown = [
      '## Mitochondrie',
      'Organite qui produit **l’énergie** de la _cellule_.',
      '',
      '- [ ] respiration',
      '- [lien](https://example.com)',
      '> note',
    ].join('\n')
    expect(markdownToPlainText(markdown)).toBe(
      'Mitochondrie\n\nOrganite qui produit l’énergie de la cellule.\n\nrespiration\nlien\n\nnote',
    )
  })

  test('a text without markdown stays the same', () => {
    const plain = 'Organite qui produit l’essentiel de l’énergie de la cellule.'
    expect(markdownToPlainText(plain)).toBe(plain)
  })
})

describe('toolbar', () => {
  test('bold wraps the selection and keeps it selected, then removes the markers', () => {
    expect(applyMarkdownAction(edit('un mot ici', 3, 6), 'BOLD')).toEqual(
      edit('un **mot** ici', 5, 8),
    )
    expect(applyMarkdownAction(edit('un **mot** ici', 5, 8), 'BOLD')).toEqual(
      edit('un mot ici', 3, 6),
    )
  })

  test('italic with no selection puts the cursor between the markers', () => {
    expect(applyMarkdownAction(edit('ab', 1), 'ITALIC')).toEqual(edit('a__b', 2))
  })

  test('code over several lines makes a code block', () => {
    expect(applyMarkdownAction(edit('a\nb', 0, 3), 'CODE')).toEqual(edit('```\na\nb\n```', 4, 7))
  })

  test('link selects the address to replace, or takes a selected address', () => {
    expect(applyMarkdownAction(edit('voir site', 5, 9), 'LINK')).toEqual(
      edit('voir [site](url)', 12, 15),
    )
    expect(applyMarkdownAction(edit('https://a.fr', 0, 12), 'LINK')).toEqual(
      edit('[](https://a.fr)', 1),
    )
  })

  test('lists', () => {
    expect(applyMarkdownAction(edit('a\nb\n\nc', 0, 6), 'NUMBERED_LIST').text).toBe(
      '1. a\n2. b\n\n3. c',
    )
    expect(applyMarkdownAction(edit('- a\n- b', 0, 7), 'TASK_LIST').text).toBe('- [ ] a\n- [ ] b')
    expect(applyMarkdownAction(edit('x\n- abc', 5), 'BULLETED_LIST')).toEqual(edit('x\nabc', 3))
  })

  test('heading prefixes the line of the cursor', () => {
    expect(applyMarkdownAction(edit('Titre', 2), 'HEADING')).toEqual(edit('### Titre', 6))
  })
})

describe('line breaks in lists', () => {
  test('start the next item, unchecked for a task', () => {
    expect(continueMarkdownList(edit('1. a', 4), edit('1. a\n', 5))).toEqual(edit('1. a\n2. ', 8))
    expect(continueMarkdownList(edit('  - [x] a', 9), edit('  - [x] a\n', 10))).toEqual(
      edit('  - [x] a\n  - [ ] ', 18),
    )
  })

  test('end the list on an empty item', () => {
    expect(continueMarkdownList(edit('- a\n- ', 6), edit('- a\n- \n', 7))).toEqual(edit('- a\n', 4))
  })

  test('leave other changes alone', () => {
    expect(continueMarkdownList(edit('a', 1), edit('a\n', 2))).toBeNull()
    expect(continueMarkdownList(edit('- a', 3), edit('- ab', 4))).toBeNull()
  })
})
