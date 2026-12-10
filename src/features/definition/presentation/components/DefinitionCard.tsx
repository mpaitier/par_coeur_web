import { Link } from 'react-router'
import { definitionPath } from '../../../../navigation/routes'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import { lastPracticeLabel } from '../../../learning/presentation/components/levelLabels'
import { LevelTimeline } from '../../../learning/presentation/components/LevelTimeline'
import type { Definition } from '../../domain/entities/Definition'
import { lastPracticedAt } from '../../domain/usecases/DefinitionUseCases'
import styles from './DefinitionCard.module.css'

// Term, learning timeline, last practice date and visibility of a definition.
// The content stays hidden, like DefinitionCard.kt. A click opens it.
export function DefinitionCard({ definition }: { readonly definition: Definition }) {
  return (
    <article className={styles.card} aria-label={definition.term}>
      <h2 className={styles.term}>
        <Link to={definitionPath(definition.id)} className={styles.link}>
          {definition.term}
        </Link>
      </h2>
      <LevelTimeline level={definition.level} stretch />
      <div className={styles.footer}>
        <span className={styles.practice}>{lastPracticeLabel(lastPracticedAt(definition))}</span>
        <VisibilityLabel isShared={definition.isShared} isPublic={definition.isPublic} />
      </div>
    </article>
  )
}
