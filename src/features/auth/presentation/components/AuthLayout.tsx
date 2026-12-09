import type { FormEvent, ReactNode } from 'react'
import styles from './AuthLayout.module.css'

interface AuthLayoutProps {
  readonly title: string
  readonly onSubmit: () => void
  readonly children: ReactNode
  // Under the form: "or", Google, link to the other screen
  readonly footer: ReactNode
}

// Centered card shared by the sign in and sign up screens
export function AuthLayout({ title, onSubmit, children, footer }: AuthLayoutProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>{title}</h1>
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
