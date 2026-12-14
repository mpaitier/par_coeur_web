import { Routes, settingsTabPath } from '../../../../navigation/routes'
import { AppLogo } from '../../../../shared/components/AppLogo'
import { ButtonLink } from '../../../../shared/components/Button'
import { useSession } from '../../../auth/presentation/viewmodels/session'
import { PRIVACY_POLICY_URL } from '../../../moderation/presentation/components/PrivacyTab'
import styles from './AccountDeletionScreen.module.css'

// Address answered by the developer, the same as in the privacy policy
export const CONTACT_EMAIL = 'mpaitier.apps@gmail.com'

// What the deletion erases, in the order of UserDataDataSource.kt and of the
// privacy policy
const ERASED = [
  'les images envoyées depuis l’appareil',
  'les années, cours, chapitres, définitions, flashcards et échéances',
  'la progression : niveaux des définitions, résultats des flashcards, dates des exercices',
  'les fiches de la librairie, donc tout ce qui était partagé',
  'les signalements envoyés, les auteurs bloqués et les utilisateurs suivis',
  'les retours envoyés depuis l’onglet Aide',
  'le nom d’utilisateur, le profil (école, promo) et l’acceptation des conditions',
  'le compte lui-même, avec son adresse e-mail',
]

// Public page that tells how to delete an account and its data, readable
// without being signed in: the Play Store asks for its address in the data
// safety form. The deletion itself stays in the settings of the app and of
// the site.
export function AccountDeletionScreen() {
  const session = useSession()
  const accountTab = settingsTabPath('account')
  return (
    <main className={styles.page}>
      <article className={styles.card}>
        <div className={styles.text}>
          <AppLogo size={56} />
          <h1 className={styles.title}>Supprimer son compte</h1>
          <p>
            Par cœur utilise un seul compte pour l’app Android et pour ce site. Le supprimer efface,
            sur les deux, tout ce qui a été créé avec.
          </p>

          <h2 className={styles.heading}>Comment faire</h2>
          <ol className={styles.list}>
            <li>
              Dans l’app Android ou sur ce site, ouvre <strong>Paramètres</strong>, onglet{' '}
              <strong>Compte</strong>, puis <strong>Supprimer mon compte</strong>.
            </li>
            <li>
              Confirme avec ton mot de passe, ou reconnecte-toi avec Google si tu t’es inscrit avec
              Google.
            </li>
          </ol>
          <p>La suppression est immédiate et ne peut pas être annulée.</p>

          <h2 className={styles.heading}>Ce qui est effacé</h2>
          <ul className={styles.list}>
            {ERASED.map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>

          <h2 className={styles.heading}>Ce qui reste</h2>
          <ul className={styles.list}>
            <li>
              le nom de l’école, s’il a été ajouté à la liste commune proposée aux autres : cette
              liste ne contient que des noms d’écoles, rattachés à aucun compte ;
            </li>
            <li>
              les copies que d’autres utilisateurs ont faites de tes contenus partagés : elles leur
              appartiennent.
            </li>
          </ul>

          <h2 className={styles.heading}>Sans accès à ton compte</h2>
          <p>
            Si tu ne peux plus te connecter, écris à{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> depuis l’adresse e-mail du
            compte en demandant sa suppression.
          </p>
          <p>
            Le détail des données enregistrées est dans la{' '}
            <a href={PRIVACY_POLICY_URL} target="_blank" rel="noreferrer">
              politique de confidentialité
            </a>
            .
          </p>
        </div>
        {session.status !== 'LOADING' && (
          <div className={styles.buttons}>
            {session.status === 'SIGNED_IN' ? (
              <ButtonLink variant="filled" to={accountTab}>
                Ouvrir les paramètres du compte
              </ButtonLink>
            ) : (
              <ButtonLink variant="filled" to={Routes.signIn} state={{ from: accountTab }}>
                Me connecter pour supprimer mon compte
              </ButtonLink>
            )}
          </div>
        )}
      </article>
    </main>
  )
}
