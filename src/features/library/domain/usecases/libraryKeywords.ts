// Firestore cannot search inside a text. Each entry stores its words and their
// beginnings instead ("mitose" gives "mi", "mit", "mito"...), so a search for
// the start of a word is an exact match on one keyword. Same rules as
// LibraryKeywords.kt, to the character: the app and the site write the same
// entries, so they must compute the same keywords.
const MIN_WORD_LENGTH = 2
const MAX_PREFIX_LENGTH = 20
const MAX_KEYWORDS = 400

const SEPARATORS = /[^\p{L}\p{Nd}]+/u
const ACCENTS = /\p{Mn}+/gu

// Lower case, without accents: "Écologie" and "ecologie" are the same word
const normalize = (text: string): string => text.toLowerCase().normalize('NFD').replace(ACCENTS, '')

// Words of a search, as they are compared to the keywords
export const searchTokens = (text: string): string[] => [
  ...new Set(
    normalize(text)
      .split(SEPARATORS)
      .filter((word) => word.length >= MIN_WORD_LENGTH)
      .map((word) => word.slice(0, MAX_PREFIX_LENGTH)),
  ),
]

export function libraryKeywords(texts: readonly string[]): string[] {
  const keywords = new Set<string>()
  for (const word of texts.flatMap(searchTokens)) {
    for (let length = MIN_WORD_LENGTH; length <= word.length; length++) {
      keywords.add(word.slice(0, length))
    }
  }
  // Compared code unit by code unit, like the sort of Kotlin strings
  return [...keywords].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).slice(0, MAX_KEYWORDS)
}
