// Version of the terms of use accepted by a user, a field of their profile
// document like on Android
export interface TermsRepository {
  // 0 when none was accepted, null while it is not known yet. Returns the
  // function that stops listening.
  observeAcceptedVersion(userId: string, listener: (version: number | null) => void): () => void

  accept(userId: string, version: number): void
}
