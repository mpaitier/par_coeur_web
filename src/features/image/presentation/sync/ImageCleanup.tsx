import { useEffect } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { CleanUpImagesUseCase } from '../../domain/usecases/ImageUseCases'

// Leaves time to the first changes made after the opening (a save that sends an image)
const START_DELAY_MILLIS = 30_000

// Listing the files counts like an upload in the free quota of Storage: once
// a week is enough
const INTERVAL_MILLIS = 7 * 24 * 60 * 60 * 1000

// Users already cleaned up since the site was opened: a failure is not tried
// again on every screen
const cleanedUsers = new Set<string>()

// A date in the future (the clock was set back) does not count
function isDue(last: number): boolean {
  const elapsed = Date.now() - last
  return elapsed < 0 || elapsed >= INTERVAL_MILLIS
}

// Once a week per user, a moment after the site opens, deletes the files in
// Storage that no definition or flashcard uses any more, like
// ImageCleanup.kt. Offline, it fails and waits for the next opening. Renders
// nothing.
export function ImageCleanup({ userId }: { readonly userId: string }) {
  const {
    definitionRepository,
    flashcardRepository,
    imageRepository,
    imageCleanupDateRepository: dates,
  } = useAppContainer()

  useEffect(() => {
    if (cleanedUsers.has(userId) || !isDue(dates.get(userId))) return undefined
    const timer = setTimeout(() => {
      cleanedUsers.add(userId)
      const cleanUp = async () => {
        // Read once loaded: before that, every file would look unused
        const [definitions, flashcards] = await Promise.all([
          definitionRepository.getDefinitions(userId),
          flashcardRepository.getFlashcards(userId),
        ])
        const used = [...definitions, ...flashcards].flatMap((it) => it.images)
        await new CleanUpImagesUseCase(imageRepository).execute(userId, used)
        dates.set(userId, Date.now())
      }
      cleanUp().catch(() => undefined)
    }, START_DELAY_MILLIS)
    return () => clearTimeout(timer)
  }, [definitionRepository, flashcardRepository, imageRepository, dates, userId])

  return null
}
