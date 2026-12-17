// Order of the items when a series takes all of them. CREATION puts the
// oldest first, and the items created before the time was recorded come
// first of all. Same names as ExerciseOrder.kt.
export const EXERCISE_ORDERS = ['RANDOM', 'CREATION', 'ALPHABETICAL'] as const
export type ExerciseOrder = (typeof EXERCISE_ORDERS)[number]

// What a series of exercises takes among the items the filter keeps: one at
// random, or all of them in the chosen order. Same as ExerciseSeries.kt.
export type ExerciseSeries =
  { readonly kind: 'ONE' } | { readonly kind: 'ALL'; readonly order: ExerciseOrder }
