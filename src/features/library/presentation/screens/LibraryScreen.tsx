import { useState } from 'react'
import { useNavigate } from 'react-router'
import { authorPath, coursePath } from '../../../../navigation/routes'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { LIBRARY_ITEM_TYPES, type LibraryEntry } from '../../domain/entities/LibraryEntry'
import type { LibraryResult } from '../../domain/entities/PublicContent'
import type { AuthorSummary } from '../../domain/entities/AuthorSummary'
import type { FollowedUser } from '../../domain/entities/FollowedUser'
import { AuthorResultCard } from '../components/AuthorCards'
import { CopyEntryDialog } from '../components/CopyEntryDialog'
import { LibraryFeedback } from '../components/LibraryFeedback'
import { relatedLabel, TYPE_LABELS } from '../components/libraryLabels'
import { LibraryResultCard } from '../components/LibraryResultCard'
import type { ReportTarget } from '../../../moderation/domain/entities/Report'
import { ReportDialog } from '../../../moderation/presentation/components/ReportDialog'
import { useLibraryViewModel, type LibraryUiState } from '../viewmodels/useLibraryViewModel'
import styles from './LibraryScreen.module.css'

// An entry being reported, and whether the item or its author is
interface PendingReport {
  readonly entry: LibraryEntry
  readonly target: ReportTarget
}

// Search in what the other users shared, and copy it into my courses, like
// LibraryScreen.kt. Every copy first asks where it goes and under which name;
// a copied course opens right away. The menu of a result opens the page of
// its author, reports it or its author, or blocks the author.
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
  const openAuthor = (entry: LibraryEntry) => void navigate(authorPath(entry.ownerId))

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
            placeholder={
              state.searchUsers
                ? 'Nom d’utilisateur'
                : 'Cours, chapitre, définition, flashcard, prof, école…'
            }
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
                aria-checked={!state.searchUsers && state.type === type}
                className={styles.chip}
                onClick={() => vm.onTypeChange(type)}
              >
                {TYPE_LABELS[type]}
              </button>
            ))}
            <button
              type="button"
              role="radio"
              aria-checked={state.searchUsers}
              className={styles.chip}
              onClick={vm.onSearchUsers}
            >
              Utilisateurs
            </button>
          </div>
          {/* Users are never "added": the filter only applies to items */}
          {!state.searchUsers && (
            <button
              type="button"
              aria-pressed={state.onlyNotAdded}
              className={styles.chip}
              onClick={() => vm.onOnlyNotAddedChange(!state.onlyNotAdded)}
            >
              Pas encore ajoutés
            </button>
          )}
        </div>
        {(state.isSearching || state.isCopying) && (
          <div className={styles.progress} role="progressbar" aria-label="Chargement" />
        )}
        <LibraryFeedback message={state.message} />
      </div>

      <main className={styles.results}>
        {state.searchUsers ? (
          <AuthorResults state={state} authors={vm.authors} followedUsers={vm.followedUsers} />
        ) : !state.hasSearched ? (
          // Before the first search, the followed users take the place of the explanation
          vm.followedUsers.length > 0 ? (
            <FollowedUsers users={vm.followedUsers} />
          ) : (
            <p className={styles.empty}>
              Les cours, chapitres, définitions et flashcards partagés par les autres utilisateurs.
              La recherche porte sur les titres, les termes, les questions, les profs, l’école, la
              promo et le nom d’utilisateur.
            </p>
          )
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
              onOpenAuthor={openAuthor}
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
                    onOpenAuthor={openAuthor}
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
          message="Ses cours, chapitres, définitions et flashcards n’apparaîtront plus dans tes recherches. Il n’est pas prévenu, et tu peux le débloquer quand tu veux dans les paramètres, onglet Aide, partie Confidentialité."
          confirmLabel="Bloquer"
          onConfirm={() => {
            const entry = blocking
            setBlocking(null)
            void vm.blockAuthor(entry)
          }}
          onDismiss={() => setBlocking(null)}
        />
      )}
      {pending && (
        <CopyEntryDialog
          entry={pending}
          copier={vm.copier}
          onConfirm={(destination, name) => {
            const entry = pending
            close()
            void vm.copy(entry, destination, name).then((copyId) => {
              // A copied course opens right away
              if (copyId && destination.kind === 'PLACE') void navigate(coursePath(copyId))
            })
          }}
          onDismiss={close}
        />
      )}
    </>
  )
}

// The users followed, to open their page again
function FollowedUsers({ users }: { readonly users: readonly FollowedUser[] }) {
  return (
    <section className={styles.followed} aria-label="Abonnements">
      <h2 className={styles.sectionTitle}>Abonnements</h2>
      {users.map((it) => (
        <AuthorResultCard
          key={it.userId}
          author={{ username: it.username, school: '', promo: '' }}
          to={authorPath(it.userId)}
        />
      ))}
    </section>
  )
}

function AuthorResults({
  state,
  authors,
  followedUsers,
}: {
  readonly state: LibraryUiState
  readonly authors: readonly AuthorSummary[]
  readonly followedUsers: readonly FollowedUser[]
}) {
  // An empty field lists the followed users
  if (!state.hasSearched || state.query.trim() === '') {
    return followedUsers.length > 0 ? (
      <FollowedUsers users={followedUsers} />
    ) : (
      <p className={styles.empty}>
        Tape le nom d’utilisateur de quelqu’un, ou son début, pour ouvrir sa page et voir tout ce
        qu’il partage. Les personnes que tu suis s’afficheront ici.
      </p>
    )
  }
  if (state.searchFailed) {
    return (
      <p className={styles.empty}>
        La recherche n’a pas abouti. Vérifier la connexion puis réessayer.
      </p>
    )
  }
  if (authors.length === 0) {
    return state.isSearching ? null : (
      <p className={styles.empty}>Aucun utilisateur ne partage sous ce nom</p>
    )
  }
  return authors.map((author) => (
    <AuthorResultCard key={author.ownerId} author={author} to={authorPath(author.ownerId)} />
  ))
}

function ResultList({
  results,
  enabled,
  onAdd,
  onOpenAuthor,
  onReport,
  onBlockAuthor,
}: {
  readonly results: readonly LibraryResult[]
  readonly enabled: boolean
  readonly onAdd: (entry: LibraryEntry) => void
  readonly onOpenAuthor: (entry: LibraryEntry) => void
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
      onOpenAuthor={() => onOpenAuthor(result.entry)}
      onReport={(target) => onReport(result.entry, target)}
      onBlockAuthor={() => onBlockAuthor(result.entry)}
    />
  ))
}
