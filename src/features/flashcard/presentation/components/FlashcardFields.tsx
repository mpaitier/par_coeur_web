import { MarkdownTextArea } from '../../../../shared/components/markdown/MarkdownTextArea'
import { TextArea } from '../../../../shared/components/TextArea'
import type { FlashcardDraft } from '../viewmodels/flashcardDraft'
import styles from './FlashcardFields.module.css'

// Smallest height of the fields, in lines
const QUESTION_ROWS = 4
const EXTRA_ROWS = 3

interface FlashcardFieldsProps {
  readonly draft: FlashcardDraft
  readonly onChange: (draft: FlashcardDraft) => void
  readonly advanced: boolean
  readonly onAdvancedChange: (advanced: boolean) => void
  // Creation only: the template stays for the next flashcard
  readonly keepTemplate?: {
    readonly checked: boolean
    readonly onChange: (checked: boolean) => void
  }
}

// Question and answer of a flashcard, for the creation and the edition, like
// the editor of FlashcardEditorScreen.kt. "Simple" gives plain fields,
// "Avancé" the Markdown toolbar and two optional fields: the hint and the
// answer template. The hint and the template are kept, even hidden in Simple.
// Two columns: question and answer on the first row, hint and template on the
// second; one column when the window is too narrow. Each field grows with
// its text and always keeps two empty lines under it.
export function FlashcardFields({
  draft,
  onChange,
  advanced,
  onAdvancedChange,
  keepTemplate,
}: FlashcardFieldsProps) {
  const set = (changes: Partial<FlashcardDraft>) => onChange({ ...draft, ...changes })
  const keepsHiddenTexts =
    !advanced && (draft.hint.trim() !== '' || draft.answerTemplate.trim() !== '')
  return (
    <div className={styles.fields}>
      <div className={styles.modes} role="radiogroup" aria-label="Mode d’édition">
        {[false, true].map((isAdvanced) => (
          <button
            key={String(isAdvanced)}
            type="button"
            role="radio"
            aria-checked={advanced === isAdvanced}
            className={styles.mode}
            onClick={() => onAdvancedChange(isAdvanced)}
          >
            {isAdvanced ? 'Avancé' : 'Simple'}
          </button>
        ))}
      </div>
      {keepsHiddenTexts && (
        <p className={styles.help}>
          L’indice et le modèle de réponse restent enregistrés, ils s’affichent en mode Avancé.
        </p>
      )}
      <div className={styles.grid}>
        {advanced ? (
          <>
            <MarkdownTextArea
              label="Question"
              rows={QUESTION_ROWS}
              autoGrow
              value={draft.question}
              onChange={(question) => set({ question })}
            />
            <MarkdownTextArea
              label="Réponse"
              rows={QUESTION_ROWS}
              autoGrow
              value={draft.answer}
              onChange={(answer) => set({ answer })}
            />
            <div className={styles.helped}>
              <MarkdownTextArea
                label="Indice (facultatif)"
                rows={EXTRA_ROWS}
                autoGrow
                value={draft.hint}
                onChange={(hint) => set({ hint })}
              />
              <p className={styles.help}>
                Une antisèche que tu peux afficher pendant l’entraînement avec le bouton (i).
              </p>
            </div>
            <div className={styles.helped}>
              <MarkdownTextArea
                label="Modèle de réponse (facultatif)"
                rows={EXTRA_ROWS}
                autoGrow
                value={draft.answerTemplate}
                onChange={(answerTemplate) => set({ answerTemplate })}
              />
              <p className={styles.help}>
                Les intitulés à ne pas réécrire à chaque fois. Pendant l’entraînement, un bouton les
                ajoute à la fin de ta réponse.
              </p>
              {keepTemplate && (
                <label className={styles.keep}>
                  <span>Garder ce modèle pour la flashcard suivante</span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={keepTemplate.checked}
                    onChange={(event) => keepTemplate.onChange(event.target.checked)}
                  />
                </label>
              )}
            </div>
          </>
        ) : (
          <>
            <TextArea
              label="Question"
              rows={QUESTION_ROWS}
              autoGrow
              value={draft.question}
              onChange={(question) => set({ question })}
            />
            <TextArea
              label="Réponse"
              rows={QUESTION_ROWS}
              autoGrow
              value={draft.answer}
              onChange={(answer) => set({ answer })}
            />
          </>
        )}
      </div>
    </div>
  )
}
