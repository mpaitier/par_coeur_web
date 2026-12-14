import { useState } from 'react'
import type { LibraryEntry, LibraryItemType } from '../../domain/entities/LibraryEntry'
import { YearPlaceDialog } from '../../../year/presentation/components/YearPlaceDialog'
import type { CopyDestination, LibraryCopier } from '../viewmodels/useLibraryCopier'
import { ChapterTargetDialog, CourseTargetDialog } from './CopyTargetDialogs'
import { entryPlaceLabel } from './libraryLabels'

const NAME_LABELS: Record<LibraryItemType, string> = {
  COURSE: 'Nom du cours',
  CHAPTER: 'Titre du chapitre',
  DEFINITION: 'Terme',
  FLASHCARD: 'Question',
}

interface CopyEntryDialogProps {
  readonly entry: LibraryEntry
  readonly copier: LibraryCopier
  readonly onConfirm: (destination: CopyDestination, name: string) => void
  readonly onDismiss: () => void
}

// Asks where a shared item goes, and under which name: a year and a period
// for a course, a course for a chapter, a chapter for a definition or a
// flashcard. The name starts as the original one. Same as CopyEntryDialog.kt.
export function CopyEntryDialog({ entry, copier, onConfirm, onDismiss }: CopyEntryDialogProps) {
  const [name, setName] = useState(entry.title)
  const [initialPlace] = useState(() => copier.suggestedPlace(entry))
  const nameField = { label: NAME_LABELS[entry.type], value: name, onChange: setName }

  switch (entry.type) {
    case 'COURSE':
      return (
        <YearPlaceDialog
          title="Ajouter à mes cours"
          confirmLabel="Ajouter"
          years={copier.years}
          initialPlace={initialPlace}
          recentColors={copier.recentColors}
          onCreateYear={copier.addYear}
          onConfirm={(place) => onConfirm({ kind: 'PLACE', place }, name)}
          onDismiss={onDismiss}
          suggestion={{
            level: entry.level ?? 'FIRST',
            naming: entry.naming,
            color: -12627531,
            periodType: entry.periodType ?? 'SEMESTER',
          }}
          message={authorPlaceMessage(entry)}
          nameField={nameField}
        />
      )
    case 'CHAPTER':
      return (
        <CourseTargetDialog
          targets={copier.copyTargets}
          nameField={nameField}
          onPick={(course) => onConfirm({ kind: 'COURSE', course }, name)}
          onDismiss={onDismiss}
        />
      )
    case 'DEFINITION':
    case 'FLASHCARD':
      return (
        <ChapterTargetDialog
          targets={copier.copyTargets}
          nameField={nameField}
          onPick={(chapter) => onConfirm({ kind: 'CHAPTER', chapter }, name)}
          onDismiss={onDismiss}
        />
      )
  }
}

// "« Électronique » est rangé en L1 · S1 par son auteur", or just the title
function authorPlaceMessage(entry: LibraryEntry): string {
  const place = entryPlaceLabel(entry)
  return place ? `« ${entry.title} » est rangé en ${place} par son auteur.` : entry.title
}
