import type { AndroidAppRepository } from '../../domain/repositories/AndroidAppRepository'

// Page of the app on the Play Store: null until it is published there. Once
// it is set, the menu links to it and GitHub is not asked anymore.
export const PLAY_STORE_URL: string | null = null

// Every release of the app, the latest first
export const RELEASES_URL = 'https://github.com/mpaitier/par_coeur/releases'

// The latest release, pre-releases included: /releases/latest on GitHub
// skips the pre-releases, and every beta is one
const LATEST_RELEASE_API = 'https://api.github.com/repos/mpaitier/par_coeur/releases?per_page=1'

type Fetch = (url: string, init: RequestInit) => Promise<Response>

// Asks GitHub once for the page of the latest release. Any failure (offline,
// rate limit of the API) gives the list of the releases instead.
export class GitHubAndroidAppRepository implements AndroidAppRepository {
  readonly #storeUrl: string | null
  readonly #fetch: Fetch
  #latest: Promise<string> | null = null

  constructor(
    storeUrl: string | null = PLAY_STORE_URL,
    fetchUrl: Fetch = (url, init) => fetch(url, init),
  ) {
    this.#storeUrl = storeUrl
    this.#fetch = fetchUrl
  }

  get fallbackUrl(): string {
    return this.#storeUrl ?? RELEASES_URL
  }

  latestDownloadUrl(): Promise<string> {
    if (this.#storeUrl !== null) return Promise.resolve(this.#storeUrl)
    this.#latest ??= this.#askGitHub()
    return this.#latest
  }

  async #askGitHub(): Promise<string> {
    try {
      const response = await this.#fetch(LATEST_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json' },
      })
      if (!response.ok) return RELEASES_URL
      const body: unknown = await response.json()
      const url: unknown = Array.isArray(body)
        ? (body[0] as { html_url?: unknown } | undefined)?.html_url
        : undefined
      return typeof url === 'string' && url.startsWith(`${RELEASES_URL}/`) ? url : RELEASES_URL
    } catch {
      return RELEASES_URL
    }
  }
}
