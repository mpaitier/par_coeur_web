import type { AndroidAppRepository } from '../features/download/domain/repositories/AndroidAppRepository'

export const TEST_RELEASES_URL = 'https://github.com/mpaitier/par_coeur/releases'
export const TEST_LATEST_RELEASE_URL = `${TEST_RELEASES_URL}/tag/v0.4.0-beta.1`

// Answers with a fixed release, without the network
export class FakeAndroidAppRepository implements AndroidAppRepository {
  readonly fallbackUrl = TEST_RELEASES_URL

  latestDownloadUrl(): Promise<string> {
    return Promise.resolve(TEST_LATEST_RELEASE_URL)
  }
}
