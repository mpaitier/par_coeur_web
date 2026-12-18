import { MarkdownTextArea } from '../../../../shared/components/markdown/MarkdownTextArea'
import { TextArea } from '../../../../shared/components/TextArea'
import type { FlashcardDraft } from '../viewmodels/flashcardDraft'
import styles from './FlashcardFields.module.css'

interface FlashcardFieldsProps {
  readonly draft: FlashcardDraft
  readonly onChange: (draft: FlashcardDraft) => void
  readonly advanced: boolean
  readonly onAdvancedChange: (advanced: boolean) => void
}

// Question and answer of a flashcard, for the creation and the edition, like
// the editor of FlashcardEditorScreen.kt. "Simple" gives plain fields,
// "Avancé" the Markdown toolbar and two optional fields: the hint and the
// answer template. The hint and the template are kept, even hidden in Simple.
export function FlashcardFields({
  draft,
  onChange,
  advanced,
  onAdvancedChange,
}: FlashcardFieldsProps) {
  const set = (changes: Partial<FlashcardDraft>) => onChange({ ...draft, ...changes })
  const keepsHiddenTexts =
    !advanced && (draft.hint.trim() !== '' || draft.answerTemplate.trim() !== '')
  return (
    <>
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
      {advanced ? (
        <>
          <MarkdownTextArea
            label="Question"
            rows={3}
            value={draft.question}
            onChange={(question) => set({ question })}
          />
          <MarkdownTextArea
            label="Réponse"
            rows={4}
            value={draft.answer}
            onChange={(answer) => set({ answer })}
          />
          <div className={styles.helped}>
            <MarkdownTextArea
              label="Indice (facultatif)"
              rows={2}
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
              rows={4}
              value={draft.answerTemplate}
              onChange={(answerTemplate) => set({ answerTemplate })}
            />
            <p className={styles.help}>
              Les intitulés à ne pas réécrire à chaque fois. Pendant l’entraînement, un bouton les
              ajoute à la fin de ta réponse.
            </p>
          </div>
        </>
      ) : (
        <>
          <TextArea
            label="Question"
            rows={3}
            value={draft.question}
            onChange={(question) => set({ question })}
          />
          <TextArea
            label="Réponse"
            rows={4}
            value={draft.answer}
            onChange={(answer) => set({ answer })}
          />
        </>
      )}
    </>
  )
}
