import type { FormEvent, ReactNode } from 'react'
import { AppLogo } from './AppLogo'
import styles from './FormCard.module.css'

interface FormCardProps {
  readonly title: string
  // Text under the title
  readonly intro?: ReactNode
  readonly onSubmit: () => void
  readonly children: ReactNode
  // Under the form: "or", Google, link to the other screen...
  readonly footer?: ReactNode
}

// Centered card with a form: sign in, sign up, profile step
export function FormCard({ title, intro, onSubmit, children, footer }: FormCardProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <AppLogo size={72} />
        <h1 className={styles.title}>{title}</h1>
        {intro}
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {children}
        </form>
        {footer}
      </div>
    </main>
  )
}

export function OrDivider() {
  return (
    <div className={styles.divider} role="separator">
      <span>ou</span>
    </div>
  )
}
