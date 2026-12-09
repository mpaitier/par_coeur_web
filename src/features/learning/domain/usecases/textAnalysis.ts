// Words made of letters (and digits or hyphens inside), everything else is a
// separator. "l’énergie" gives "l", "’", "énergie": the elided article is a
// word of its own. Same rules as TextAnalysis.kt.
const TOKEN = /\p{L}[\p{L}\p{N}-]*|[^\p{L}]+/gu
const STARTS_WITH_LETTER = /^\p{L}/u
const DIACRITICS = /\p{Mn}+/gu

const MIN_IMPORTANT_WORD_LENGTH = 3

// Common French words that are never hidden: hiding them teaches nothing
// prettier-ignore
const COMMON_WORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'au', 'aux', 'et', 'ou', 'mais', 'donc', 'or',
  'ni', 'car', 'que', 'qui', 'quoi', 'dont', 'ce', 'cet', 'cette', 'ces', 'se', 'sa', 'son', 'ses',
  'leur', 'leurs', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'notre', 'nos', 'votre', 'vos', 'il',
  'elle', 'ils', 'elles', 'on', 'je', 'tu', 'nous', 'vous', 'me', 'te', 'lui', 'en', 'ne', 'pas',
  'plus', 'par', 'pour', 'sur', 'sous', 'dans', 'avec', 'sans', 'entre', 'vers', 'chez', 'est',
  'sont', 'etre', 'ete', 'avoir', 'ont', 'fait', 'faire', 'comme', 'si', 'tout', 'tous', 'toute',
  'toutes', 'tres', 'peu', 'aussi', 'meme', 'autre', 'autres', 'afin', 'ainsi', 'alors', 'cela',
  'ceci', 'celui', 'celle', 'ceux', 'celles', 'lors', 'selon', 'chaque', 'plusieurs', 'certains',
  'certaines', 'quelque', 'quelques', 'a', 'y',
])

// One piece of text: a word or the separator between two words
export interface TextToken {
  readonly text: string
  readonly isWord: boolean
}

export function tokenize(text: string): TextToken[] {
  return [...text.matchAll(TOKEN)].map(([match]) => ({
    text: match,
    isWord: STARTS_WITH_LETTER.test(match),
  }))
}

// Lower case without accents, to compare answers leniently
export const normalizeWord = (word: string): string =>
  word.trim().toLowerCase().normalize('NFD').replace(DIACRITICS, '')

// A word worth learning: long enough and not a common word
export const isImportantWord = (word: string): boolean =>
  word.length >= MIN_IMPORTANT_WORD_LENGTH && !COMMON_WORDS.has(normalizeWord(word))

// Case and accents are not checked: "Energie" is accepted for "énergie"
export const isCorrectAnswer = (expected: string, given: string): boolean =>
  normalizeWord(expected) === normalizeWord(given)
