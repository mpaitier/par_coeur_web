import { useMemo, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { Icon } from '../../../../shared/components/Icon'
import type { Definition } from '../../../definition/domain/entities/Definition'
import {
  FLASHCARD_STATUSES,
  type Flashcard,
  type FlashcardStatus,
} from '../../../flashcard/domain/entities/Flashcard'
import type { FlashcardFilter } from '../../../flashcard/domain/entities/FlashcardFilter'
import { PickFlashcardsUseCase } from '../../../flashcard/domain/usecases/FlashcardUseCases'
import type { ExerciseFilter } from '../../domain/entities/ExerciseFilter'
import {
  EXERCISE_ORDERS,
  type ExerciseOrder,
  type ExerciseSeries,
} from '../../domain/entities/ExerciseSeries'
import type { LearningLevel } from '../../domain/entities/LearningLevel'
import { PickExerciseDefinitionsUseCase } from '../../domain/usecases/LearningUseCases'
import styles from './ExerciseDialog.module.css'
import { LevelRangeSlider } from './LevelRangeSlider'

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
  HINT: 'Vrai avec l’indice',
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

const ORDER_LABELS: Record<ExerciseOrder, string> = {
  RANDOM: 'Aléatoire',
  CREATION: 'Ordre de création',
  ALPHABETICAL: 'Ordre alphabétique',
}

const pick = new PickExerciseDefinitionsUseCase()
const pickFlashcards = new PickFlashcardsUseCase()

// The series chosen on a tab: one item at random or all of them, and the
// order of all of them
interface SeriesChoice {
  readonly all: boolean
  readonly order: ExerciseOrder
}

// All of them in a random order at first, like on Android
const FIRST_CHOICE: SeriesChoice = { all: true, order: 'RANDOM' }

const seriesOf = (choice: SeriesChoice): ExerciseSeries =>
  choice.all ? { kind: 'ALL', order: choice.order } : { kind: 'ONE' }

// The exercises, like GamesDialog.kt: the chapters first (from a course),
// then one tab per exercise. Fill-in-the-blanks texts keep a range of levels,
// flashcards keep their last results. On each tab, one item at random or all
// of them, then their order; only the start button, next to cancel, launches
// the series of the open tab.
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
  // Each tab keeps its own choice
  const [clozeChoice, setClozeChoice] = useState<SeriesChoice>(FIRST_CHOICE)
  const [flashcardChoice, setFlashcardChoice] = useState<SeriesChoice>(FIRST_CHOICE)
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

  return (
    <Dialog
      title="Exercice"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button
            disabled={(tab === 'cloze' ? matching : matchingFlashcards) === 0}
            onClick={() =>
              tab === 'cloze'
                ? onStart(pick.pick(definitions, filter, seriesOf(clozeChoice)))
                : onStartFlashcards(
                    pickFlashcards.pick(flashcards, flashcardFilter, seriesOf(flashcardChoice)),
                  )
            }
          >
            <Icon name="play" size={18} />
            Lancer
          </Button>
        </>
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
          <LevelRangeSlider
            from={from}
            to={to}
            onChange={(nextFrom, nextTo) => {
              setFrom(nextFrom)
              setTo(nextTo)
            }}
          />
          <p className={styles.matching}>Définitions concernées : {matching}</p>
          <SeriesPicker
            oneLabel="Une définition au hasard"
            choice={clozeChoice}
            onChange={setClozeChoice}
          />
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
          <SeriesPicker
            oneLabel="Une flashcard au hasard"
            choice={flashcardChoice}
            onChange={setFlashcardChoice}
          />
        </section>
      )}
    </Dialog>
  )
}

// One item at random or all of them, then, for all of them, their order
function SeriesPicker({
  oneLabel,
  choice,
  onChange,
}: {
  readonly oneLabel: string
  readonly choice: SeriesChoice
  readonly onChange: (choice: SeriesChoice) => void
}) {
  return (
    <>
      <div className={styles.chips} role="radiogroup" aria-label="Série">
        <button
          type="button"
          role="radio"
          className={styles.chip}
          aria-checked={!choice.all}
          onClick={() => onChange({ ...choice, all: false })}
        >
          <Icon name="die" size={18} />
          {oneLabel}
        </button>
        <button
          type="button"
          role="radio"
          className={styles.chip}
          aria-checked={choice.all}
          onClick={() => onChange({ ...choice, all: true })}
        >
          <Icon name="dice" size={18} />
          Toutes
        </button>
      </div>
      {choice.all && (
        <>
          <h3 className={styles.heading}>Ordre</h3>
          <div className={styles.chips} role="radiogroup" aria-label="Ordre">
            {EXERCISE_ORDERS.map((order) => (
              <button
                key={order}
                type="button"
                role="radio"
                className={styles.chip}
                aria-checked={order === choice.order}
                onClick={() => onChange({ ...choice, order })}
              >
                {order === choice.order && <Icon name="check" size={18} />}
                {ORDER_LABELS[order]}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}
