import styles from './VisibilityLabel.module.css'

// "Dans la librairie" for a shared item, "Privé" for an item kept private,
// nothing for an item public but inside a private parent. Same rule as
// VisibilityLabel.kt.
export function VisibilityLabel({ isShared, isPublic }: { isShared: boolean; isPublic: boolean }) {
  if (isShared) {
    return (
      <span className={styles.label}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 17.93A8 8 0 0 1 4 12c0-.62.08-1.21.21-1.79L9 15v1a2 2 0 0 0 2 2v1.93zm6.9-2.54A2 2 0 0 0 16 16h-1v-3a1 1 0 0 0-1-1H8v-2h2a1 1 0 0 0 1-1V7h2a2 2 0 0 0 2-2v-.41a8 8 0 0 1 2.9 12.8z"
          />
        </svg>
        Dans la librairie
      </span>
    )
  }
  if (isPublic) return null
  return (
    <span className={styles.label}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          fill="currentColor"
          d="M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2z"
        />
      </svg>
      Privé
    </span>
  )
}
