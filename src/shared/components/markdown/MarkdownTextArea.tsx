import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import {
  applyMarkdownAction,
  continueMarkdownList,
  MARKDOWN_ACTIONS,
  type MarkdownAction,
  type MarkdownEdit,
} from '../../../core/markdown/markdownEditing'
import { Icon } from '../Icon'
import type { IconName } from '../icons'
import { useAutoGrow } from '../useAutoGrow'
import { MarkdownText } from './MarkdownText'
import styles from './MarkdownTextArea.module.css'

interface MarkdownTextAreaProps {
  readonly label: string
  readonly value: string
  readonly onChange: (value: string) => void
  readonly rows?: number
  readonly placeholder?: string
  // As tall as the text plus two empty lines, never under rows
  readonly autoGrow?: boolean
}

const TOOLS: Readonly<Record<MarkdownAction, { readonly icon: IconName; readonly label: string }>> =
  {
    HEADING: { icon: 'heading', label: 'Titre' },
    BOLD: { icon: 'bold', label: 'Gras' },
    ITALIC: { icon: 'italic', label: 'Italique' },
    STRIKETHROUGH: { icon: 'strikethrough', label: 'Barré' },
    QUOTE: { icon: 'quote', label: 'Citation' },
    CODE: { icon: 'code', label: 'Code' },
    LINK: { icon: 'link', label: 'Lien' },
    NUMBERED_LIST: { icon: 'numberedList', label: 'Liste numérotée' },
    BULLETED_LIST: { icon: 'bulletedList', label: 'Liste à puces' },
    TASK_LIST: { icon: 'checklist', label: 'Liste de tâches' },
  }

// A field for a text written in Markdown, laid out like the comment box of
// GitHub: "Écrire" and "Aperçu" tabs, and a toolbar shown while the field has
// the focus. A click on a tool does not take the focus: the cursor stays in
// the text and the keyboard of a phone stays open. Same as MarkdownTextField.kt.
export function MarkdownTextArea({
  label,
  value,
  onChange,
  rows = 5,
  placeholder,
  autoGrow = false,
}: MarkdownTextAreaProps) {
  const id = useId()
  const textArea = useRef<HTMLTextAreaElement>(null)
  // Selection to put back once React has written the new text
  const pendingSelection = useRef<{ start: number; end: number } | null>(null)
  const [preview, setPreview] = useState(false)
  const [focused, setFocused] = useState(false)
  useAutoGrow(textArea, value, rows, autoGrow && !preview)

  useLayoutEffect(() => {
    const selection = pendingSelection.current
    const element = textArea.current
    if (selection === null || element === null) return
    pendingSelection.current = null
    element.focus()
    element.setSelectionRange(selection.start, selection.end)
  })

  const current = (): MarkdownEdit => {
    const element = textArea.current
    return element === null
      ? { text: value, start: value.length, end: value.length }
      : { text: element.value, start: element.selectionStart, end: element.selectionEnd }
  }

  const apply = (edit: MarkdownEdit) => {
    pendingSelection.current = { start: edit.start, end: edit.end }
    onChange(edit.text)
  }

  // A line break typed at the end of a list item starts the next item
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    const before = current()
    if (before.start !== before.end) return
    const cursor = before.start
    const after: MarkdownEdit = {
      text: `${before.text.slice(0, cursor)}\n${before.text.slice(cursor)}`,
      start: cursor + 1,
      end: cursor + 1,
    }
    const continued = continueMarkdownList(before, after)
    if (continued === null) return
    event.preventDefault()
    apply(continued)
  }

  // The toolbar stays while the focus is anywhere in the field, tools included
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }

  const showPreview = (show: boolean) => {
    if (show === preview) return
    setPreview(show)
    if (show) setFocused(false)
    // Back to "Écrire": the cursor goes back to the end of the text
    else pendingSelection.current = { start: value.length, end: value.length }
  }

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.box} onFocus={() => setFocused(true)} onBlur={onBlur}>
        <div className={styles.header}>
          <div role="tablist" aria-label="Écrire ou voir l’aperçu" className={styles.tabs}>
            <Tab selected={!preview} onSelect={() => showPreview(false)}>
              Écrire
            </Tab>
            <Tab selected={preview} onSelect={() => showPreview(true)}>
              Aperçu
            </Tab>
          </div>
        </div>
        {focused && !preview && (
          <div role="toolbar" aria-label="Mise en forme" className={styles.tools}>
            {MARKDOWN_ACTIONS.map((action) => (
              <button
                key={action}
                type="button"
                className={styles.tool}
                aria-label={TOOLS[action].label}
                title={TOOLS[action].label}
                // Keeps the focus in the text: no blur, no keyboard closing
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => apply(applyMarkdownAction(current(), action))}
              >
                <Icon name={TOOLS[action].icon} size={20} />
              </button>
            ))}
          </div>
        )}
        {preview ? (
          <div className={styles.preview} style={{ minHeight: `${rows * 1.5}em` }}>
            {value.trim() === '' ? (
              <p className={styles.empty}>Rien à afficher</p>
            ) : (
              <MarkdownText markdown={value} />
            )}
          </div>
        ) : (
          <textarea
            ref={textArea}
            id={id}
            rows={rows}
            className={autoGrow ? `${styles.input} ${styles.grows}` : styles.input}
            value={value}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
          />
        )}
      </div>
    </div>
  )
}

function Tab({
  selected,
  onSelect,
  children,
}: {
  readonly selected: boolean
  readonly onSelect: () => void
  readonly children: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={styles.tab}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onSelect}
    >
      {children}
    </button>
  )
}
