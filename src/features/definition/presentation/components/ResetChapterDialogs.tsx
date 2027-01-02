import { useState } from 'react'
import { ConfirmResetDialog, FinalResetDialog } from '../../../../shared/components/ResetDialogs'

interface ResetChapterDialogsProps {
  readonly chapterTitle: string
  readonly onConfirm: () => void
  readonly onDismiss: () => void
}

// The two confirmations asked before resetting every definition of a chapter
export function ResetChapterDialogs({
  chapterTitle,
  onConfirm,
  onDismiss,
}: ResetChapterDialogsProps) {
  const [firstConfirmed, setFirstConfirmed] = useState(false)
  return firstConfirmed ? (
    <FinalResetDialog
      title="Vraiment tout réinitialiser ?"
      message="Dernière vérification : la progression de ce chapitre ne pourra pas être récupérée."
      onConfirm={onConfirm}
      onDismiss={onDismiss}
    />
  ) : (
    <ConfirmResetDialog
      title="Réinitialiser le chapitre ?"
      message={`Toutes les définitions de « ${chapterTitle} » repasseront à « Pas commencée » et leurs révisions seront effacées. Les flashcards ne changent pas. Pour confirmer, maintenir le bouton 2 secondes.`}
      onConfirm={() => setFirstConfirmed(true)}
      onDismiss={onDismiss}
    />
  )
}
