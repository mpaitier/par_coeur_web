import { useEffect } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { CleanUpImagesUseCase } from '../../domain/usecases/ImageUseCases'

// Leaves time to the first changes made after the opening (a save that sends an image)
const START_DELAY_MILLIS = 30_000

// Users already cleaned up since the site was opened
const cleanedUsers = new Set<string>()

// Once per opening of the site and per user, deletes the files in Storage
// that no definition or flashcard uses any more, like ImageCleanup.kt.
// Offline, it fails and waits for the next opening. Renders nothing.
export function ImageCleanup({ userId }: { readonly userId: string }) {
  const { definitionRepository, flashcardRepository, imageRepository } = useAppContainer()

  useEffect(() => {
    if (cleanedUsers.has(userId)) return undefined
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
      }
      cleanUp().catch(() => undefined)
    }, START_DELAY_MILLIS)
    return () => clearTimeout(timer)
  }, [definitionRepository, flashcardRepository, imageRepository, userId])

  return null
}
