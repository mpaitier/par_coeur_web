import { useState } from 'react'
import { useNavigate } from 'react-router'
import { coursePath } from '../../../../navigation/routes'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { YearPlaceDialog } from '../../../year/presentation/components/YearPlaceDialog'
import { LIBRARY_ITEM_TYPES, type LibraryEntry } from '../../domain/entities/LibraryEntry'
import type { LibraryResult } from '../../domain/entities/PublicContent'
import { ChapterTargetDialog, CourseTargetDialog } from '../components/CopyTargetDialogs'
import { entryPlaceLabel, relatedLabel, TYPE_LABELS } from '../components/libraryLabels'
import { LibraryResultCard } from '../components/LibraryResultCard'
import type { ReportTarget } from '../../../moderation/domain/entities/Report'
import { ReportDialog } from '../../../moderation/presentation/components/ReportDialog'
import { useLibraryViewModel, type LibraryMessage } from '../viewmodels/useLibraryViewModel'
import styles from './LibraryScreen.module.css'

// An entry being reported, and whether the item or its author is
interface PendingReport {
  readonly entry: LibraryEntry
  readonly target: ReportTarget
}

// Search in what the other users shared, and copy it into my courses, like
// LibraryScreen.kt. Every copy first asks where it goes; a copied course
// opens right away. The menu of a result reports it or its author, or blocks
// the author.
export function LibraryScreen() {
  const user = useCurrentUser()
  const vm = useLibraryViewModel(user.id)
  const navigate = useNavigate()
  const [pending, setPending] = useState<LibraryEntry | null>(null)
  const [reporting, setReporting] = useState<PendingReport | null>(null)
  // Entry whose author the user is about to block
  const [blocking, setBlocking] = useState<LibraryEntry | null>(null)
  const { state, results } = vm
  const onReport = (entry: LibraryEntry, target: ReportTarget) => setReporting({ entry, target })

  const close = () => setPending(null)
  // With no direct match, the related items are the whole answer: shown at once
  const relatedShown = state.relatedExpanded || results.direct.length === 0

  return (
    <>
      <TopBar title="Librairie" />
      <div className={styles.search}>
        <form
          role="search"
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            vm.search()
          }}
        >
          <input
            type="search"
            className={styles.input}
            aria-label="Rechercher dans la librairie"
            placeholder="Cours, chapitre, définition, flashcard, prof, école…"
            value={state.query}
            onChange={(event) => vm.onQueryChange(event.target.value)}
          />
          <button type="submit" className={styles.submit}>
            Rechercher
          </button>
        </form>
        <div className={styles.filters}>
          <div role="radiogroup" aria-label="Type" className={styles.chips}>
            {LIBRARY_ITEM_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={state.type === type}
                className={styles.chip}
                onClick={() => vm.onTypeChange(type)}
              >
                {TYPE_LABELS[type]}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={state.onlyNotAdded}
            className={styles.chip}
            onClick={() => vm.onOnlyNotAddedChange(!state.onlyNotAdded)}
          >
            Pas encore ajoutés
          </button>
        </div>
        {(state.isSearching || state.isCopying) && (
          <div className={styles.progress} role="progressbar" aria-label="Chargement" />
        )}
        <LibraryFeedback message={state.message} />
      </div>

      <main className={styles.results}>
        {!state.hasSearched ? (
          <p className={styles.empty}>
            Les cours, chapitres, définitions et flashcards partagés par les autres utilisateurs. La
            recherche porte sur les titres, les termes, les questions, les profs, l’école, la promo
            et le nom d’utilisateur.
          </p>
        ) : state.searchFailed ? (
          <p className={styles.empty}>
            La recherche n’a pas abouti. Vérifier la connexion puis réessayer.
          </p>
        ) : results.direct.length === 0 && results.related.length === 0 ? (
          !state.isSearching && <p className={styles.empty}>Aucun résultat</p>
        ) : (
          <>
            <ResultList
              results={results.direct}
              enabled={!state.isCopying}
              onAdd={setPending}
              onReport={onReport}
              onBlockAuthor={setBlocking}
            />
            {results.related.length > 0 && (
              <>
                <button
                  type="button"
                  className={styles.related}
                  aria-expanded={relatedShown}
                  onClick={() => vm.onRelatedExpandedChange(!relatedShown)}
                >
                  {relatedLabel(state.type, results.related.length)}
                  <span aria-hidden="true">{relatedShown ? '▴' : '▾'}</span>
                </button>
                {relatedShown && (
                  <ResultList
                    results={results.related}
                    enabled={!state.isCopying}
                    onAdd={setPending}
                    onReport={onReport}
                    onBlockAuthor={setBlocking}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>

      {reporting && (
        <ReportDialog
          target={reporting.target}
          subject={reporting.target === 'CONTENT' ? reporting.entry.title : reporting.entry.author}
          onConfirm={(reason, comment) => {
            setReporting(null)
            void vm.report(reporting.entry, reporting.target, reason, comment)
          }}
          onDismiss={() => setReporting(null)}
        />
      )}
      {blocking && (
        <ConfirmDialog
          title={`Bloquer ${blocking.author} ?`}
          message="Ses cours, chapitres, définitions et flashcards n’apparaîtront plus dans tes recherches. Il n’est pas prévenu, et tu peux le débloquer quand tu veux dans les paramètres, onglet Confidentialité."
          confirmLabel="Bloquer"
          onConfirm={() => {
            const entry = blocking
            setBlocking(null)
            void vm.blockAuthor(entry)
          }}
          onDismiss={() => setBlocking(null)}
        />
      )}
      {pending?.type === 'COURSE' && (
        <YearPlaceDialog
          title="Ajouter à mes cours"
          confirmLabel="Ajouter"
          years={vm.years}
          initialPlace={vm.suggestedPlace(pending)}
          recentColors={vm.recentColors}
          onCreateYear={vm.addYear}
          onConfirm={(place) => {
            const entry = pending
            close()
            void vm.copyCourse(entry, place).then((courseId) => {
              if (courseId) void navigate(coursePath(courseId))
            })
          }}
          onDismiss={close}
          suggestion={{
            level: pending.level ?? 'FIRST',
            naming: pending.naming,
            color: -12627531,
            periodType: pending.periodType ?? 'SEMESTER',
          }}
          message={authorPlaceMessage(pending)}
        />
      )}
      {pending?.type === 'CHAPTER' && (
        <CourseTargetDialog
          targets={vm.copyTargets}
          onPick={(course) => {
            close()
            vm.copyChapter(pending, course)
          }}
          onDismiss={close}
        />
      )}
      {(pending?.type === 'DEFINITION' || pending?.type === 'FLASHCARD') && (
        <ChapterTargetDialog
          targets={vm.copyTargets}
          onPick={(chapter) => {
            close()
            if (pending.type === 'DEFINITION') vm.copyDefinition(pending, chapter)
            else vm.copyFlashcard(pending, chapter)
          }}
          onDismiss={close}
        />
      )}
    </>
  )
}

function ResultList({
  results,
  enabled,
  onAdd,
  onReport,
  onBlockAuthor,
}: {
  readonly results: readonly LibraryResult[]
  readonly enabled: boolean
  readonly onAdd: (entry: LibraryEntry) => void
  readonly onReport: (entry: LibraryEntry, target: ReportTarget) => void
  readonly onBlockAuthor: (entry: LibraryEntry) => void
}) {
  return results.map((result) => (
    <LibraryResultCard
      key={result.entry.id}
      entry={result.entry}
      alreadyAdded={result.alreadyAdded}
      enabled={enabled}
      onAdd={() => onAdd(result.entry)}
      onReport={(target) => onReport(result.entry, target)}
      onBlockAuthor={() => onBlockAuthor(result.entry)}
    />
  ))
}

function LibraryFeedback({ message }: { readonly message: LibraryMessage | null }) {
  switch (message?.kind) {
    case undefined:
      return null
    case 'COPIED':
      return (
        <p className={styles.success} role="status">
          {message.target === '' ? 'Cours ajouté' : `Ajouté à « ${message.target} »`}
        </p>
      )
    case 'COPY_FAILED':
      return (
        <p className={styles.error} role="alert">
          La copie a échoué. Vérifier la connexion puis réessayer.
        </p>
      )
    case 'REPORTED':
      return (
        <p className={styles.success} role="status">
          Signalement envoyé, merci.
        </p>
      )
    case 'REPORT_FAILED':
      return (
        <p className={styles.error} role="alert">
          Le signalement n’a pas pu être envoyé.
        </p>
      )
    case 'BLOCKED':
      return (
        <p className={styles.success} role="status">
          {message.username} est bloqué, ses contenus n’apparaissent plus.
        </p>
      )
  }
}

// "« Électronique » est rangé en L1 · S1 par son auteur", or just the title
function authorPlaceMessage(entry: LibraryEntry): string {
  const place = entryPlaceLabel(entry)
  return place ? `« ${entry.title} » est rangé en ${place} par son auteur.` : entry.title
}
