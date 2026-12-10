import type { ReactNode } from 'react'
import styles from './SettingsSection.module.css'

// A titled block of a settings tab, like SettingsSection.kt
export function SettingsSection({
  title,
  children,
}: {
  readonly title: string
  readonly children: ReactNode
}) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      {children}
    </section>
  )
}

// Small grey text under the controls of a section
export function SettingsInfo({ children }: { readonly children: ReactNode }) {
  return <p className={styles.info}>{children}</p>
}
