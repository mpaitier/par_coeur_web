// Id of a school document: case, accents and punctuation ignored, so
// "ISEN Nantes" and "isen-nantes" are the same school. Same rule as
// schoolKey() in FirestoreSchoolDataSource.kt.
export function schoolKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}+/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
