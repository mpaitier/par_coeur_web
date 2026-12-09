// Readers for the fields of a Firestore document. A missing field or one of
// the wrong type takes the default value, like kotlinx.serialization with
// default values on Android: documents written by another version stay
// readable.
export const textField = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback

export const intField = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isInteger(value) ? value : fallback

export const booleanField = (value: unknown, fallback = false): boolean =>
  typeof value === 'boolean' ? value : fallback

export const textListField = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((it): it is string => typeof it === 'string') : []

export const intListField = (value: unknown, fallback: number[] = []): number[] =>
  Array.isArray(value)
    ? value.filter((it): it is number => typeof it === 'number' && Number.isInteger(it))
    : fallback

// Name of an enum stored as text; an unknown value (written by a newer
// version) falls back to the first one, like the mappers on Android
export function enumField<T extends string>(value: unknown, values: readonly T[]): T {
  const found = values.find((candidate) => candidate === value)
  return found ?? (values[0] as T)
}
