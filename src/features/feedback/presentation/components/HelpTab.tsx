import { CONTACT_EMAIL } from '../../../../core/utils/contact'
import { Button } from '../../../../shared/components/Button'
import { TextArea } from '../../../../shared/components/TextArea'
import { TextField } from '../../../../shared/components/TextField'
import {
  SettingsInfo,
  SettingsSection,
} from '../../../settings/presentation/components/SettingsSection'
import sectionStyles from '../../../settings/presentation/components/SettingsSection.module.css'
import {
  MAX_FEEDBACK_LENGTH,
  MAX_FEEDBACK_SUBJECT_LENGTH,
  type FeedbackType,
} from '../../domain/entities/Feedback'
import { useFeedbackViewModel } from '../viewmodels/useFeedbackViewModel'
import styles from './HelpTab.module.css'

const TYPES: readonly { readonly type: FeedbackType; readonly label: string }[] = [
  { type: 'BUG', label: 'Signaler un bug' },
  { type: 'IDEA', label: 'Proposer une idée' },
]

// Report a bug or suggest an idea, and the version of the site, like HelpTab.kt
export function HelpTab() {
  const vm = useFeedbackViewModel()
  const { state } = vm
  return (
    <>
      <SettingsSection title="Faire un retour">
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            if (vm.canSend) void vm.send()
          }}
        >
          <div role="radiogroup" aria-label="Type de retour" className={styles.chips}>
            {TYPES.map((it) => (
              <button
                key={it.type}
                type="button"
                role="radio"
                aria-checked={state.type === it.type}
                className={styles.chip}
                onClick={() => vm.setType(it.type)}
              >
                {it.label}
              </button>
            ))}
          </div>
          <TextField
            label="Objet"
            value={state.subject}
            onChange={vm.setSubject}
            maxLength={MAX_FEEDBACK_SUBJECT_LENGTH}
            supportingText={`${state.subject.length} / ${MAX_FEEDBACK_SUBJECT_LENGTH}`}
          />
          <TextArea
            label={
              state.type === 'BUG'
                ? 'Ce qui ne marche pas, et comment le reproduire'
                : 'Ton idée, en détail'
            }
            value={state.message}
            onChange={vm.setMessage}
            maxLength={MAX_FEEDBACK_LENGTH}
            rows={6}
          />
          <span className={styles.counter}>
            {state.message.length} / {MAX_FEEDBACK_LENGTH}
          </span>
          {vm.email !== null && (
            <label className={styles.consent}>
              <input
                type="checkbox"
                checked={state.allowContact}
                onChange={(event) => vm.setAllowContact(event.target.checked)}
              />
              J’accepte d’être recontacté à {vm.email}
            </label>
          )}
          <SettingsInfo>
            La version du site, le navigateur et le système sont joints au message, pour aider à
            reproduire un bug.
          </SettingsInfo>
          <Button type="submit" disabled={!vm.canSend}>
            Envoyer
          </Button>
          {state.sent && (
            <p className={sectionStyles.success} role="status">
              Merci, ton retour est bien parti.
            </p>
          )}
          {state.failed && (
            <p className={sectionStyles.error} role="alert">
              Le retour n’a pas pu être envoyé.
            </p>
          )}
        </form>
      </SettingsSection>
      <SettingsSection title="À propos">
        <p className={sectionStyles.value}>Par cœur, site web {PAR_COEUR_VERSION}</p>
        <a className={styles.mail} href={`mailto:${CONTACT_EMAIL}`}>
          Écrire à {CONTACT_EMAIL}
        </a>
      </SettingsSection>
    </>
  )
}
