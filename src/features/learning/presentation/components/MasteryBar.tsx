import { RESULT_COLORS } from '../../../flashcard/presentation/components/resultLabels'
import {
  MASTERY_STATES,
  masteryTotal,
  type Mastery,
  type MasteryState,
} from '../../domain/entities/Mastery'
import styles from './Mastery.module.css'

const STATE_LABELS: Record<MasteryState, string> = {
  RIGHT: 'appris',
  HINT: 'avec l’indice',
  ALMOST: 'presque',
  WRONG: 'faux',
  NEW: 'à découvrir',
}

// How well the definitions and flashcards of a chapter or a course are known:
// one part per state, as wide as its share, in the colors of the training.
// Nothing without anything to learn.
export function MasteryBar({ mastery }: { readonly mastery: Mastery }) {
  if (masteryTotal(mastery) === 0) return null
  const states = MASTERY_STATES.filter((state) => mastery[state] > 0)
  return (
    <div
      role="img"
      aria-label={states.map((state) => `${mastery[state]} ${STATE_LABELS[state]}`).join(', ')}
      className={styles.bar}
    >
      {states.map((state) => (
        <span
          key={state}
          className={styles.part}
          style={{
            flexGrow: mastery[state],
            background: state === 'NEW' ? undefined : RESULT_COLORS[state],
          }}
        />
      ))}
    </div>
  )
}
