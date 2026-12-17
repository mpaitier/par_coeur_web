import { useRef } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { markdownToPlainText } from '../../../../core/markdown/markdown'
import { toHexColor } from '../../../../core/utils/color'
import { chapterPath, Routes } from '../../../../navigation/routes'
import { Button } from '../../../../shared/components/Button'
import { TextArea } from '../../../../shared/components/TextArea'
import { TextField } from '../../../../shared/components/TextField'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import {
  DUPLICATE_POLICIES,
  TERM_SEPARATORS,
  TRANSFER_KINDS,
  type TransferKind,
} from '../../domain/entities/TermList'
import { isEmptyPlan } from '../../domain/entities/TermList'
import {
  DUPLICATE_LABELS,
  KIND_LABELS,
  plural,
  POLICY_INFOS,
  POLICY_LABELS,
  SEPARATOR_LABELS,
  SKIP_REASON_LABELS,
} from '../components/transferLabels'
import {
  useTermImportViewModel,
  type ImportError,
  type TermImportUiState,
} from '../viewmodels/useTermImportViewModel'
import styles from './TermImportScreen.module.css'

// Files the picker offers: CSV and text, which some systems give without type
const ACCEPTED_FILES = '.csv,.txt,.tsv,text/plain,text/csv,text/tab-separated-values'

const ERROR_MESSAGES: Record<ImportError, string> = {
  FILE: 'Le fichier n’a pas pu être lu. Choisis un fichier texte ou CSV de moins de 5 Mo.',
  NOTHING_FOUND: 'Ce texte ne contient aucune ligne à importer.',
}

// A list pasted or read from a file, added to a chapter after a preview, like
// TermImportScreen.kt. From the preview, the back arrow returns to the text.
export function TermImportScreen() {
  const user = useCurrentUser()
  const { chapterId = '' } = useParams()
  const [params] = useSearchParams()
  const initialKind: TransferKind =
    params.get('kind') === 'flashcards' ? 'FLASHCARDS' : 'DEFINITIONS'
  const vm = useTermImportViewModel(user.id, chapterId, initialKind)
  const navigate = useNavigate()
  const { state } = vm

  if (state.chapter === null) return <TopBar title="" backTo={Routes.home} />
  if (state.chapter === undefined) return <Navigate to={Routes.home} replace />

  // Back to the tab of the kind imported
  const chapterUrl = chapterPath(chapterId) + (state.kind === 'FLASHCARDS' ? '?tab=flashcards' : '')
  return (
    <>
      <TopBar
        title={state.chapterLabel}
        {...(state.course && { accentColor: toHexColor(state.course.color) })}
        {...(state.step === 'PREVIEW' && !state.importing
          ? { onBack: vm.editText }
          : { backTo: chapterUrl })}
      />
      <main className={styles.content}>
        <h2 className={styles.heading}>Importer une liste</h2>
        {state.step === 'INPUT' && <InputStep state={state} vm={vm} />}
        {state.step === 'PREVIEW' && <PreviewStep state={state} vm={vm} />}
        {state.step === 'DONE' && (
          <DoneStep state={state} onBack={() => void navigate(chapterUrl)} onRestart={vm.restart} />
        )}
      </main>
    </>
  )
}

type ViewModel = ReturnType<typeof useTermImportViewModel>

interface StepProps {
  readonly state: TermImportUiState
  readonly vm: ViewModel
}

function InputStep({ state, vm }: StepProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  return (
    <>
      <p className={styles.info}>
        Une ligne par élément : le terme, un séparateur (tabulation, point-virgule, deux-points ou
        virgule), puis la définition. Une définition sur plusieurs lignes se met entre guillemets.
        Les fichiers CSV et les exports texte de Quizlet et d’Anki sont acceptés.
      </p>
      <Button
        variant="outlined"
        fullWidth
        disabled={state.reading}
        onClick={() => fileInput.current?.click()}
      >
        Ouvrir un fichier (CSV, texte)
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_FILES}
        hidden
        aria-label="Fichier à importer"
        onChange={(event) => {
          const file = event.target.files?.[0]
          // The same file can be picked again
          event.target.value = ''
          if (file) void vm.pickFile(file)
        }}
      />
      {state.reading && <div className={styles.progress} role="progressbar" />}
      <div className={styles.listInput}>
        <TextArea
          label="Liste à importer"
          value={state.text}
          rows={14}
          placeholder={
            'Mitose : division en deux cellules filles\nMéiose : deux divisions successives'
          }
          spellCheck={false}
          onChange={vm.setText}
        />
      </div>
      {state.error !== null && (
        <p className={styles.error} role="alert">
          {ERROR_MESSAGES[state.error]}
        </p>
      )}
      <div className={styles.bottom}>
        <Button
          fullWidth
          disabled={state.text.trim() === '' || state.reading}
          onClick={vm.showPreview}
        >
          Aperçu
        </Button>
      </div>
    </>
  )
}

function PreviewStep({ state, vm }: StepProps) {
  const { options, plan } = state
  const autoSelected = !options.custom && options.separator === null
  const summary = [
    `${plan.additions.length} à ajouter`,
    plan.replacements.length > 0 && `${plan.replacements.length} à remplacer`,
    plan.ignored > 0 && plural(plan.ignored, 'ignoré'),
  ]
    .filter(Boolean)
    .join(' · ')
  const count = plan.additions.length + plan.replacements.length
  const allChecked = state.rows.every((it) => it.checked)
  return (
    <>
      <section className={styles.options} aria-label="Options de l’import">
        <h3 className={styles.optionTitle}>Importer comme</h3>
        <div className={styles.chips} role="radiogroup" aria-label="Importer comme">
          {TRANSFER_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              role="radio"
              className={styles.chip}
              aria-checked={state.kind === kind}
              onClick={() => vm.setKind(kind)}
            >
              {KIND_LABELS[kind]}
            </button>
          ))}
        </div>

        <h3 className={styles.optionTitle}>Séparateur</h3>
        <div className={styles.chips} role="radiogroup" aria-label="Séparateur">
          <button
            type="button"
            role="radio"
            className={styles.chip}
            aria-checked={autoSelected}
            onClick={() => vm.setSeparator(null)}
          >
            {autoSelected && state.usedSeparator !== null
              ? `Auto : ${SEPARATOR_LABELS[state.usedSeparator]}`
              : 'Auto'}
          </button>
          {TERM_SEPARATORS.map((separator) => (
            <button
              key={separator}
              type="button"
              role="radio"
              className={styles.chip}
              aria-checked={!options.custom && options.separator === separator}
              onClick={() => vm.setSeparator(separator)}
            >
              {SEPARATOR_LABELS[separator]}
            </button>
          ))}
          <button
            type="button"
            role="radio"
            className={styles.chip}
            aria-checked={options.custom}
            onClick={vm.useCustomSeparators}
          >
            Personnalisé
          </button>
        </div>
        {options.custom && (
          <>
            <div className={styles.customFields}>
              <TextField
                label="Terme / définition"
                value={options.customTerm}
                onChange={vm.setCustomTerm}
              />
              <TextField
                label="Entre éléments"
                value={options.customRow}
                placeholder="Retour à la ligne"
                onChange={vm.setCustomRow}
              />
            </div>
            <p className={styles.small}>
              Les séparateurs sont pris tels quels, sur plusieurs caractères si besoin (par exemple
              « --- » et « ; » comme dans l’export Quizlet). Seul le premier séparateur terme /
              définition d’un élément compte. Sans séparateur entre éléments, un retour à la ligne
              sépare les éléments.
            </p>
          </>
        )}
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={options.joinLooseLines}
            onChange={(event) => vm.setJoinLooseLines(event.target.checked)}
          />
          <span>
            Rattacher les lignes sans séparateur à la définition du dessus (exports Quizlet)
          </span>
        </label>

        {state.duplicateCount > 0 && (
          <>
            <h3 className={styles.optionTitle}>{plural(state.duplicateCount, 'doublon')}</h3>
            <div className={styles.chips} role="radiogroup" aria-label="Doublons">
              {DUPLICATE_POLICIES.map((policy) => (
                <button
                  key={policy}
                  type="button"
                  role="radio"
                  className={styles.chip}
                  aria-checked={state.policy === policy}
                  onClick={() => vm.setPolicy(policy)}
                >
                  {POLICY_LABELS[policy]}
                </button>
              ))}
            </div>
            <p className={styles.small}>{POLICY_INFOS[state.policy]}</p>
          </>
        )}
      </section>

      <div className={styles.summary}>
        <p className={styles.summaryText}>{summary}</p>
        {state.rows.length > 0 && (
          <Button variant="text" onClick={vm.toggleAll}>
            {allChecked ? 'Tout décocher' : 'Tout cocher'}
          </Button>
        )}
      </div>
      <ul className={styles.rows} aria-label="Éléments à importer">
        {state.rows.map((row) => (
          <li key={row.index}>
            <label className={styles.row}>
              <input
                type="checkbox"
                checked={row.checked}
                onChange={() => vm.toggleRow(row.index)}
              />
              <span className={styles.rowText}>
                <span className={styles.term}>{row.term.entry.term}</span>
                <span className={styles.rowContent}>
                  {markdownToPlainText(row.term.entry.content)}
                </span>
                <span className={row.duplicate ? styles.duplicate : styles.note}>
                  {[`Ligne ${row.term.line}`, row.duplicate && DUPLICATE_LABELS[state.policy]]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      {state.skipped.length > 0 && (
        <section className={styles.skipped} aria-label="Lignes ignorées">
          <h3 className={styles.skippedTitle}>
            {plural(state.skipped.length, 'ligne ignorée', 'lignes ignorées')}
          </h3>
          <p className={styles.small}>
            Corrige-les dans le texte ou change de séparateur pour les importer.
          </p>
          {state.skipped.map((line) => (
            <div key={line.line} className={styles.skippedLine}>
              <span className={styles.skipReason}>
                Ligne {line.line} · {SKIP_REASON_LABELS[line.reason]}
              </span>
              <code className={styles.skippedText}>{line.text}</code>
            </div>
          ))}
        </section>
      )}

      <div className={styles.bottom}>
        {state.importing && <div className={styles.progress} role="progressbar" />}
        <Button
          fullWidth
          disabled={state.importing || isEmptyPlan(plan)}
          onClick={() => void vm.importList()}
        >
          Importer{' '}
          {state.kind === 'DEFINITIONS' ? plural(count, 'définition') : plural(count, 'flashcard')}
        </Button>
      </div>
    </>
  )
}

function DoneStep({
  state,
  onBack,
  onRestart,
}: {
  readonly state: TermImportUiState
  readonly onBack: () => void
  readonly onRestart: () => void
}) {
  const { result } = state
  return (
    <>
      <div role="status" className={styles.done}>
        <p className={styles.doneTitle}>Import terminé</p>
        {result !== null && (
          <>
            <p>
              {state.kind === 'DEFINITIONS'
                ? plural(result.added, 'définition ajoutée', 'définitions ajoutées')
                : plural(result.added, 'flashcard ajoutée', 'flashcards ajoutées')}
            </p>
            {result.replaced > 0 && (
              <p>
                {result.replaced > 1
                  ? `${result.replaced} éléments remplacés, avec leur progression`
                  : `${result.replaced} élément remplacé, avec sa progression`}
              </p>
            )}
          </>
        )}
      </div>
      <div className={styles.bottom}>
        <Button fullWidth onClick={onBack}>
          Retour au chapitre
        </Button>
        <Button variant="outlined" fullWidth onClick={onRestart}>
          Importer une autre liste
        </Button>
      </div>
    </>
  )
}
