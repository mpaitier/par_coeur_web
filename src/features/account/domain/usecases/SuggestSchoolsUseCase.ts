const MIN_LENGTH = 2
const MAX_SUGGESTIONS = 5

// Lower case, without accents, to compare names
const simplify = (text: string): string =>
  text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}+/gu, '')

// Schools whose name contains what the user typed, case and accents ignored:
// those starting with it first, then alphabetical order. Nothing to suggest
// before the first letters, nor once the name is typed exactly.
export class SuggestSchoolsUseCase {
  execute(schools: readonly string[], typed: string): string[] {
    const query = simplify(typed)
    if (query.length < MIN_LENGTH) return []
    const matching = [...new Set(schools)].filter((school) => simplify(school).includes(query))
    if (matching.some((school) => simplify(school) === query)) return []
    return matching
      .map((school) => ({ school, key: simplify(school) }))
      .sort((a, b) => {
        const aStarts = a.key.startsWith(query)
        const bStarts = b.key.startsWith(query)
        if (aStarts !== bStarts) return aStarts ? -1 : 1
        // Plain comparison, like Kotlin's String order on Android
        return a.key < b.key ? -1 : a.key > b.key ? 1 : 0
      })
      .slice(0, MAX_SUGGESTIONS)
      .map(({ school }) => school)
  }
}
