// Where to get the Android app
export interface AndroidAppRepository {
  // Address shown before the latest one is known, or if it cannot be
  readonly fallbackUrl: string
  // Page of the latest version: the Play Store once the app is there, the
  // latest GitHub release until then
  latestDownloadUrl(): Promise<string>
}
