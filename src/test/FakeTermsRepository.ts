import type { TermsRepository } from '../features/moderation/domain/repositories/TermsRepository'

// Terms of use accepted in memory, for the tests. Every user starts with
// acceptedVersion; unknown simulates a server that has not answered yet.
export class FakeTermsRepository implements TermsRepository {
  readonly #versions = new Map<string, number>()
  readonly #listeners = new Set<{ userId: string; notify: () => void }>()
  readonly #initialVersion: number
  unknown = false
  readonly calls: string[] = []

  constructor(acceptedVersion: number) {
    this.#initialVersion = acceptedVersion
  }

  observeAcceptedVersion(userId: string, listener: (version: number | null) => void): () => void {
    const entry = { userId, notify: () => listener(this.unknown ? null : this.#get(userId)) }
    this.#listeners.add(entry)
    entry.notify()
    return () => this.#listeners.delete(entry)
  }

  accept(userId: string, version: number): void {
    this.calls.push(`accept:${version}`)
    this.#versions.set(userId, version)
    for (const entry of this.#listeners) if (entry.userId === userId) entry.notify()
  }

  #get(userId: string): number {
    return this.#versions.get(userId) ?? this.#initialVersion
  }
}
