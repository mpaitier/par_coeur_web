import { GitHubAndroidAppRepository, RELEASES_URL } from './repositories/GitHubAndroidAppRepository'

const LATEST = `${RELEASES_URL}/tag/v0.4.0-beta.1`

const answer =
  (body: unknown, status = 200) =>
  () =>
    Promise.resolve(new Response(JSON.stringify(body), { status }))

test('the latest release comes from GitHub, asked only once', async () => {
  let calls = 0
  const repository = new GitHubAndroidAppRepository(null, (url) => {
    calls += 1
    expect(url).toContain('/repos/mpaitier/par_coeur/releases?per_page=1')
    return answer([{ html_url: LATEST, prerelease: true }])()
  })
  expect(repository.fallbackUrl).toBe(RELEASES_URL)
  expect(await repository.latestDownloadUrl()).toBe(LATEST)
  expect(await repository.latestDownloadUrl()).toBe(LATEST)
  expect(calls).toBe(1)
})

test('without an answer from GitHub, the list of the releases', async () => {
  const offline = new GitHubAndroidAppRepository(null, () => Promise.reject(new Error('offline')))
  expect(await offline.latestDownloadUrl()).toBe(RELEASES_URL)
  const limited = new GitHubAndroidAppRepository(null, answer({ message: 'rate limit' }, 403))
  expect(await limited.latestDownloadUrl()).toBe(RELEASES_URL)
  const empty = new GitHubAndroidAppRepository(null, answer([]))
  expect(await empty.latestDownloadUrl()).toBe(RELEASES_URL)
  const elsewhere = new GitHubAndroidAppRepository(null, answer([{ html_url: 'https://x.y/' }]))
  expect(await elsewhere.latestDownloadUrl()).toBe(RELEASES_URL)
})

test('once on the Play Store, the store and nothing else', async () => {
  const store = 'https://play.google.com/store/apps/details?id=com.mpaitier.parcoeur'
  const repository = new GitHubAndroidAppRepository(store, () => {
    throw new Error('GitHub must not be asked')
  })
  expect(repository.fallbackUrl).toBe(store)
  expect(await repository.latestDownloadUrl()).toBe(store)
})
