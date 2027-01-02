import { useCallback, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { exercisePath, Routes, type ExerciseState } from '../../../../navigation/routes'
import { ConfettiExplosion } from '../../../../shared/components/confetti/ConfettiExplosion'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextArea } from '../../../../shared/components/TextArea'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { DefinitionFields } from '../../../definition/presentation/components/DefinitionFields'
import { isExact, type ExerciseKind } from '../../domain/entities/Exercise'
import { BlankPageCorrection } from '../components/BlankPageCorrection'
import { ClozeText } from '../components/ClozeText'
import { ExerciseResult } from '../components/ExerciseResult'
import panels from '../components/ExercisePanels.module.css'
import { levelLabel } from '../components/levelLabels'
import { SeriesRecap } from '../components/SeriesRecap'
import { WordChoices } from '../components/WordChoices'
import { ImageGallery } from '../../../image/presentation/components/ImageGallery'
import { useExerciseViewModel } from '../viewmodels/useExerciseViewModel'
import styles from './ExerciseScreen.module.css'

const INSTRUCTIONS: Record<ExerciseKind, string> = {
  PLACE_WORDS:
    'Clique sur un mot pour le placer dans le premier trou libre, ou clique d’abord sur un trou pour le choisir.',
  FIRST_LETTER: 'Complète chaque mot à partir de sa première lettre.',
  EMPTY_BLANKS: 'Retrouve les mots manquants.',
  BLANK_PAGE: 'Écris la définition de mémoire, au caractère près.',
}

// Confetti over the exercise when it completes a chapter. They stay here, above
// the exercise and its recap, to go on from one to the other.
export function ExerciseScreen() {
  const [celebrating, setCelebrating] = useState(false)
  const celebrate = useCallback(() => setCelebrating(true), [])
  return (
    <>
      <Exercise onChapterLearned={celebrate} />
      {celebrating && <ConfettiExplosion onEnd={() => setCelebrating(false)} />}
    </>
  )
}

// Exercise of the next step of a definition, then its correction, like
// ExerciseScreen.kt. "Modifier" in the correction fixes the definition.
function Exercise({ onChapterLearned }: { readonly onChapterLearned: () => void }) {
  const user = useCurrentUser()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const ids = (params.get('ids') ?? '').split(',').filter((it) => it !== '')
  const index = Math.min(
    Math.max(Number(params.get('i') ?? 0) || 0, 0),
    Math.max(ids.length - 1, 0),
  )
  const vm = useExerciseViewModel(user.id, ids, index, onChapterLearned)
  const [editing, setEditing] = useState(false)
  const from = (location.state as ExerciseState | null)?.from ?? Routes.home
  const finish = () => void navigate(from)
  const exercise = vm.exercise

  if (vm.showRecap) {
    return (
      <>
        <TopBar title="Récapitulatif" backTo={from} />
        <main className={styles.content}>
          <SeriesRecap outcomes={vm.outcomes} onFinish={finish} />
        </main>
      </>
    )
  }
  if (vm.loading) return <TopBar title="" backTo={from} />
  if (!exercise) {
    return (
      <>
        <TopBar title="" backTo={from} />
        <p className={styles.notFound}>Cette définition n’existe plus.</p>
      </>
    )
  }

  const { state } = vm
  const blankPage = state.blankPage
  return (
    <>
      <TopBar
        title={exercise.term}
        backTo={from}
        actions={
          vm.checked && (
            <Button variant="text" onClick={() => setEditing(true)}>
              Modifier
            </Button>
          )
        }
      />
      <main className={styles.content}>
        {vm.total > 1 && (
          <p className={styles.position}>
            Définition {vm.position} sur {vm.total}
          </p>
        )}
        <header className={styles.header}>
          <h2 className={styles.level}>{levelLabel(exercise.targetLevel)}</h2>
          <p className={styles.instruction}>{INSTRUCTIONS[exercise.kind]}</p>
        </header>
        <ImageGallery images={exercise.images} />
        <form
          className={styles.exercise}
          onSubmit={(event) => {
            event.preventDefault()
            vm.check()
          }}
        >
          {exercise.kind === 'BLANK_PAGE' ? (
            blankPage === null ? (
              <TextArea
                label="Ta définition"
                rows={8}
                value={state.blankPageText}
                onChange={vm.setBlankPageText}
              />
            ) : (
              <BlankPageCorrection result={blankPage} content={exercise.content} />
            )
          ) : (
            <>
              <ClozeText
                key={vm.attempt}
                parts={exercise.parts}
                kind={exercise.kind}
                answers={state.answers}
                placedWords={
                  new Map(
                    [...state.placed].map(([blank, choice]) => [
                      blank,
                      exercise.choices[choice] ?? '',
                    ]),
                  )
                }
                selectedBlank={state.selectedBlank}
                correctBlanks={state.correct}
                givenAnswers={state.given}
                onBlankClick={vm.selectBlank}
                onAnswerChange={vm.setAnswer}
              />
              {exercise.kind === 'PLACE_WORDS' && !vm.checked && (
                <WordChoices
                  choices={exercise.choices}
                  used={new Set(state.placed.values())}
                  onChoice={vm.placeChoice}
                />
              )}
            </>
          )}
          {!vm.checked && (
            <Button type="submit" fullWidth disabled={!vm.canCheck}>
              Vérifier
            </Button>
          )}
        </form>
        {vm.awaitsBlanksVerdict && (
          <section className={panels.panel} aria-label="Réponses à vérifier">
            <h2 className={panels.error}>
              {vm.wrongBlanks.size === 1
                ? '1 réponse ne correspond pas'
                : `${vm.wrongBlanks.size} réponses ne correspondent pas`}
            </h2>
            <p className={panels.legend}>
              Barré : ta réponse, suivie du mot attendu. Si ce ne sont que des fautes de frappe, tu
              peux compter l’exercice juste.
            </p>
            <div className={panels.verdict}>
              <Button
                variant="outlined"
                className={panels.wrongButton}
                onClick={() => vm.judgeBlanks(false)}
              >
                ✗ Faux
              </Button>
              <Button variant="outlined" onClick={vm.retry}>
                Réessayer
              </Button>
              <Button
                variant="outlined"
                className={panels.rightButton}
                onClick={() => vm.judgeBlanks(true)}
              >
                ✓ Vrai
              </Button>
            </div>
          </section>
        )}
        {blankPage !== null && !isExact(blankPage) && !vm.decided && (
          <section className={panels.panel} aria-label="Ton verdict">
            <h2>Ces erreurs remettent-elles en cause ce que tu as appris ?</h2>
            <div className={panels.buttons}>
              <Button variant="outlined" onClick={() => vm.judgeBlankPage(false)}>
                À revoir
              </Button>
              <Button onClick={() => vm.judgeBlankPage(true)}>Je valide</Button>
            </div>
          </section>
        )}
        {vm.decided && (
          <ExerciseResult
            passed={vm.passed}
            targetLevel={exercise.targetLevel}
            onRetry={vm.retry}
            onFinish={finish}
            // The level was saved: a new exercise starts at the next step
            onContinue={vm.retry}
            onNext={
              vm.hasNext
                ? () =>
                    void navigate(exercisePath(ids, index + 1), {
                      replace: true,
                      state: location.state,
                    })
                : null
            }
            onRecap={vm.canShowRecap ? vm.openRecap : null}
          />
        )}
      </main>
      {editing && (
        <EditDefinitionDialog
          term={exercise.term}
          content={exercise.content}
          onConfirm={(term, content) => {
            setEditing(false)
            void vm.editDefinition(term, content)
          }}
          onDismiss={() => setEditing(false)}
        />
      )}
    </>
  )
}

interface EditDefinitionDialogProps {
  readonly term: string
  readonly content: string
  readonly onConfirm: (term: string, content: string) => void
  readonly onDismiss: () => void
}

function EditDefinitionDialog({ term, content, onConfirm, onDismiss }: EditDefinitionDialogProps) {
  const [draft, setDraft] = useState({ term, content })
  const canSave = draft.term.trim() !== '' && draft.content.trim() !== ''
  return (
    <Dialog
      title="Modifier la définition"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button
            variant="text"
            disabled={!canSave}
            onClick={() => onConfirm(draft.term, draft.content)}
          >
            Enregistrer
          </Button>
        </>
      }
    >
      <DefinitionFields
        term={draft.term}
        content={draft.content}
        onTermChange={(value) => setDraft((d) => ({ ...d, term: value }))}
        onContentChange={(value) => setDraft((d) => ({ ...d, content: value }))}
      />
    </Dialog>
  )
}
