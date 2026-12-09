// Outcome of an action that can fail with a known error, like Kotlin's Result
// on Android but with a typed error instead of an exception
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }

export const success = <T>(value: T): Result<T, never> => ({ ok: true, value })

export const failure = <E>(error: E): Result<never, E> => ({ ok: false, error })
