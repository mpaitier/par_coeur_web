import { Icon } from '../../../../shared/components/Icon'
import styles from './Mastery.module.css'

// Next to the title of a chapter or a course once everything in it is learned
export function LearnedBadge() {
  return (
    <span className={styles.badge}>
      <Icon name="check" size={16} />
      Appris
    </span>
  )
}
