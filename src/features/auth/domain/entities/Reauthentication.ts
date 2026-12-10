// Proof asked again before a sensitive action (deleting the account):
// Firebase refuses it when the last sign in is too old. On the web, Google
// opens its window again instead of handing a token.
export type Reauthentication =
  { readonly kind: 'PASSWORD'; readonly password: string } | { readonly kind: 'GOOGLE' }
