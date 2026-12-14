// Result of the last copy, report or block, in the library and on the user
// pages. target is the name of the course or chapter a copy went into, empty
// for a whole course.
export type LibraryMessage =
  | { readonly kind: 'COPIED'; readonly target: string }
  | { readonly kind: 'COPY_FAILED' }
  | { readonly kind: 'REPORTED' }
  | { readonly kind: 'REPORT_FAILED' }
  | { readonly kind: 'BLOCKED'; readonly username: string }
