import { useRef, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import styles from './NewDefinitionDialog.module.css'
import { DefinitionFields } from './DefinitionFields'

interface NewDefinitionDialogProps {
  // Resolves with the saved term, null when nothing was saved
  readonly onAdd: (term: string, content: string) => Promise<string | null>
  readonly onDismiss: () => void
}

// Adds definitions one after the other: after each one the fields are emptied
// and "« Diode » ajoutée" is shown, like "En ajouter une autre ?" on Android
export function NewDefinitionDialog({ onAdd, onDismiss }: NewDefinitionDialogProps) {
  const [term, setTerm] = useState('')
  const [content, setContent] = useState('')
  const [added, setAdded] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const canAdd = term.trim() !== '' && content.trim() !== ''

  const add = async () => {
    if (!canAdd) return
    const saved = await onAdd(term, content)
    if (saved === null) return
    setAdded(saved)
    setTerm('')
    setContent('')
    form.current?.querySelector('input')?.focus()
  }

  return (
    <Dialog
      title="Nouvelle définition"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            {added ? 'Terminer' : 'Annuler'}
          </Button>
          <Button variant="text" disabled={!canAdd} onClick={() => void add()}>
            Ajouter
          </Button>
        </>
      }
    >
      <form
        ref={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void add()
        }}
      >
        <DefinitionFields
          term={term}
          content={content}
          onTermChange={(value) => {
            setTerm(value)
            setAdded(null)
          }}
          onContentChange={setContent}
        />
      </form>
      {added && (
        <p className={styles.added} role="status">
          « {added} » ajoutée. En ajouter une autre ?
        </p>
      )}
    </Dialog>
  )
}
