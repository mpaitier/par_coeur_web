import { useMemo, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type { Definition } from '../../../definition/domain/entities/Definition'
import {
  FLASHCARD_STATUSES,
  type Flashcard,
  type FlashcardStatus,
} from '../../../flashcard/domain/entities/Flashcard'
import type { FlashcardFilter } from '../../../flashcard/domain/entities/FlashcardFilter'
import { PickFlashcardsUseCase } from '../../../flashcard/domain/usecases/FlashcardUseCases'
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

export type ExerciseTab = 'cloze' | 'flashcards'

const STATUS_LABELS: Record<FlashcardStatus, string> = {
  NEW: 'Nouvelles',
  WRONG: 'Faux',
  ALMOST: 'Presque',
  RIGHT: 'Vrai',
}

interface ExerciseDialogProps {
  // Definitions and flashcards among which the series is drawn
  readonly definitions: readonly Definition[]
  readonly flashcards: readonly Flashcard[]
  // From a course: its chapters, all chosen at first. Empty from a chapter.
  readonly chapters?: readonly ExerciseChapter[]
  // Receives the definitions of the series, in their order
  readonly onStart: (definitionIds: string[]) => void
  // Receives the flashcards of the round, in their order
  readonly onStartFlashcards: (flashcardIds: string[]) => void
  readonly onDismiss: () => void
  readonly initialTab?: ExerciseTab
}

const pick = new PickExerciseDefinitionsUseCase()
const pickFlashcards = new PickFlashcardsUseCase()

// The exercises, like GamesDialog.kt: the chapters first (from a course),
// then one tab per exercise. Fill-in-the-blanks texts keep a range of levels,
// flashcards keep their last results. Then one at random or all of them in a
// random order.
export function ExerciseDialog({
  definitions,
  flashcards,
  chapters = [],
  onStart,
  onStartFlashcards,
  onDismiss,
  initialTab = 'cloze',
}: ExerciseDialogProps) {
  const [tab, setTab] = useState<ExerciseTab>(initialTab)
  // Statuses left out by the user: every status is chosen at first
  const [excludedStatuses, setExcludedStatuses] = useState<ReadonlySet<FlashcardStatus>>(new Set())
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
  const flashcardFilter = useMemo(
    (): FlashcardFilter => ({
      statuses: new Set(FLASHCARD_STATUSES.filter((it) => !excludedStatuses.has(it))),
      chapterIds: filter.chapterIds,
    }),
    [excludedStatuses, filter.chapterIds],
  )
  const matching = pick.count(definitions, filter)
  const matchingFlashcards = pickFlashcards.count(flashcards, flashcardFilter)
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
      <div className={styles.tabs} role="tablist" aria-label="Exercices">
        <button
          type="button"
          role="tab"
          className={styles.tab}
          aria-selected={tab === 'cloze'}
          onClick={() => setTab('cloze')}
        >
          Textes à trous
        </button>
        <button
          type="button"
          role="tab"
          className={styles.tab}
          aria-selected={tab === 'flashcards'}
          onClick={() => setTab('flashcards')}
        >
          Flashcards
        </button>
      </div>
      {tab === 'cloze' ? (
        <section className={styles.section} role="tabpanel" aria-label="Textes à trous">
          <p className={styles.description}>
            Chaque définition tirée est interrogée au niveau où tu en es. Garde seulement les
            niveaux voulus.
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
      ) : (
        <section className={styles.section} role="tabpanel" aria-label="Flashcards">
          <p className={styles.description}>
            Réponds à chaque carte, puis retourne-la. Garde seulement les cartes selon leur dernier
            résultat.
          </p>
          <h3 className={styles.heading}>Dernier résultat</h3>
          <div className={styles.chips}>
            {FLASHCARD_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={styles.chip}
                aria-pressed={!excludedStatuses.has(status)}
                onClick={() =>
                  setExcludedStatuses((current) => {
                    const next = new Set(current)
                    if (!next.delete(status)) next.add(status)
                    return next
                  })
                }
              >
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
          <p className={styles.matching}>Flashcards concernées : {matchingFlashcards}</p>
          <Button
            variant="outlined"
            fullWidth
            disabled={matchingFlashcards === 0}
            onClick={() => onStartFlashcards(pickFlashcards.one(flashcards, flashcardFilter))}
          >
            Une flashcard au hasard
          </Button>
          <Button
            variant="outlined"
            fullWidth
            disabled={matchingFlashcards === 0}
            onClick={() => onStartFlashcards(pickFlashcards.all(flashcards, flashcardFilter))}
          >
            Toutes, dans le désordre
          </Button>
        </section>
      )}
    </Dialog>
  )
}
