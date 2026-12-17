import type {
  DuplicatePolicy,
  ExistingTerm,
  TermEntry,
  TermImportPlan,
  TermReplacement,
} from '../entities/TermList'

// Two terms are the same when they only differ by case and spaces: "Mitose"
// and " mitose ". Accents count. \s of Kotlin only matches ASCII spaces.
const termKey = (term: string): string =>
  term
    .trim()
    .toLowerCase()
    .replace(/[ \t\n\v\f\r]+/g, ' ')

// Indexes of the entries whose term is already in the chapter or earlier in
// the list
export function termDuplicates(
  entries: readonly TermEntry[],
  existing: readonly ExistingTerm[],
): Set<number> {
  const seen = new Set(existing.map((it) => termKey(it.term)))
  const duplicates = new Set<number>()
  entries.forEach((entry, index) => {
    const key = termKey(entry.term)
    if (seen.has(key)) duplicates.add(index)
    else seen.add(key)
  })
  return duplicates
}

// Decides what an import adds and replaces, like PlanTermImportUseCase.kt.
//
// - SKIP: an entry whose term is already in the chapter, or earlier in the
//   list, is left out.
// - REPLACE: an entry whose term is in the chapter gives it its definition,
//   keeping its progress and images; when a term is several times in the
//   list, the last definition wins. An identical definition changes nothing.
// - KEEP_BOTH: everything is added.
export function planTermImport(
  entries: readonly TermEntry[],
  existing: readonly ExistingTerm[],
  policy: DuplicatePolicy,
): TermImportPlan {
  switch (policy) {
    case 'KEEP_BOTH':
      return { additions: entries, replacements: [], ignored: 0 }
    case 'SKIP': {
      const duplicates = termDuplicates(entries, existing)
      return {
        additions: entries.filter((_, index) => !duplicates.has(index)),
        replacements: [],
        ignored: duplicates.size,
      }
    }
    case 'REPLACE':
      return replace(entries, existing)
  }
}

function replace(entries: readonly TermEntry[], existing: readonly ExistingTerm[]): TermImportPlan {
  // The first element of the chapter with this term is the one replaced
  const existingByKey = new Map<string, ExistingTerm>()
  for (const it of existing) {
    const key = termKey(it.term)
    if (!existingByKey.has(key)) existingByKey.set(key, it)
  }
  // A term seen again keeps its place and takes the new definition
  const additions = new Map<string, TermEntry>()
  const replacements = new Map<string, TermReplacement>()
  let ignored = 0
  for (const entry of entries) {
    const key = termKey(entry.term)
    const target = existingByKey.get(key)
    const seen = target === undefined ? additions : replacements
    if (seen.has(key)) ignored++
    if (target === undefined) additions.set(key, entry)
    else replacements.set(key, { id: target.id, term: target.term, content: entry.content })
  }
  const changed = [...replacements.values()].filter((replacement) => {
    const target = existingByKey.get(termKey(replacement.term))
    return replacement.content.trim() !== target?.content.trim()
  })
  return {
    additions: [...additions.values()],
    replacements: changed,
    ignored: ignored + replacements.size - changed.length,
  }
}
