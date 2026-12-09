import { useMemo, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { ExerciseFilter } from '../../domain/entities/ExerciseFilter'
import { LEARNING_LEVELS, type LearningLevel } from '../../domain/entities/LearningLevel'
import { PickExerciseDefinitionsUseCase } from '../../domain/usecases/LearningUseCases'
import styles from './ExerciseDialog.module.css'
import { levelLabel } from './levelLabels'

// A chapter that can be chosen, with its number if it has one
export interface ExerciseChapter {
  readonly id: string
  readonly title: string
}

interface ExerciseDialogProps {
  // Definitions among which the series is drawn
  readonly definitions: readonly Definition[]
  // From a course: its chapters, all chosen at first. Empty from a chapter.
  readonly chapters?: readonly ExerciseChapter[]
  // Receives the definitions of the series, in their order
  readonly onStart: (definitionIds: string[]) => void
  readonly onDismiss: () => void
}

const pick = new PickExerciseDefinitionsUseCase()

// The fill-in-the-blanks exercises, like GamesDialog.kt: the chapters first
// (from a course), then the range of levels to keep, then one definition at
// random or all of them in a random order. The flashcards tab comes with the
// flashcards.
export function ExerciseDialog({
  definitions,
  chapters = [],
  onStart,
  onDismiss,
}: ExerciseDialogProps) {
  const [from, setFrom] = useState<LearningLevel>('NOT_STARTED')
  const [to, setTo] = useState<LearningLevel>('LEVEL_4')
  // Chapters left out by the user
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set())
  const filter = useMemo(
    (): ExerciseFilter => ({
      from,
      to,
      chapterIds:
        chapters.length === 0
          ? null
          : new Set(chapters.map((it) => it.id).filter((id) => !excluded.has(id))),
    }),
    [from, to, chapters, excluded],
  )
  const matching = pick.count(definitions, filter)
  const fromIndex = LEARNING_LEVELS.indexOf(from)
  const toIndex = LEARNING_LEVELS.indexOf(to)

  return (
    <Dialog
      title="Exercice"
      onDismiss={onDismiss}
      actions={
        <Button variant="text" onClick={onDismiss}>
          Annuler
        </Button>
      }
    >
      {chapters.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.heading}>Chapitres</h3>
          <div className={styles.chips}>
            {chapters.map((chapter) => (
              <button
                key={chapter.id}
                type="button"
                className={styles.chip}
                aria-pressed={!excluded.has(chapter.id)}
                onClick={() =>
                  setExcluded((current) => {
                    const next = new Set(current)
                    if (!next.delete(chapter.id)) next.add(chapter.id)
                    return next
                  })
                }
              >
                {chapter.title}
              </button>
            ))}
          </div>
        </section>
      )}
      <section className={styles.section}>
        <h3 className={styles.heading}>Textes à trous</h3>
        <p className={styles.description}>
          Chaque définition tirée est interrogée au niveau où tu en es. Garde seulement les niveaux
          voulus.
        </p>
        <label className={styles.select}>
          <span>Du niveau</span>
          <select
            value={from}
            onChange={(event) => {
              const level = event.target.value as LearningLevel
              setFrom(level)
              // The range stays in order
              if (LEARNING_LEVELS.indexOf(level) > toIndex) setTo(level)
            }}
          >
            {LEARNING_LEVELS.map((level) => (
              <option key={level} value={level}>
                {levelLabel(level)}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.select}>
          <span>Au niveau</span>
          <select
            value={to}
            onChange={(event) => {
              const level = event.target.value as LearningLevel
              setTo(level)
              if (LEARNING_LEVELS.indexOf(level) < fromIndex) setFrom(level)
            }}
          >
            {LEARNING_LEVELS.map((level) => (
              <option key={level} value={level}>
                {levelLabel(level)}
              </option>
            ))}
          </select>
        </label>
        <p className={styles.matching}>Définitions concernées : {matching}</p>
        <Button
          variant="outlined"
          fullWidth
          disabled={matching === 0}
          onClick={() => onStart(pick.one(definitions, filter))}
        >
          Une définition au hasard
        </Button>
        <Button
          variant="outlined"
          fullWidth
          disabled={matching === 0}
          onClick={() => onStart(pick.all(definitions, filter))}
        >
          Toutes, dans le désordre
        </Button>
      </section>
    </Dialog>
  )
}
