import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'
import { isValidImageLink } from '../../domain/entities/ElementImage'
import { ImageHostingInfoButton } from './ImageHostingInfo'
import styles from './Images.module.css'

interface ImageLinkDialogProps {
  readonly onConfirm: (url: string) => void
  readonly onDismiss: () => void
}

type LoadState = 'LOADING' | 'LOADED' | 'FAILED'

// Asks for the address of an image on the web. The image is loaded as it is
// typed: it can only be added once it shows, since the site and the app
// display it the same way. Same as ImageLinkDialog.kt.
export function ImageLinkDialog({ onConfirm, onDismiss }: ImageLinkDialogProps) {
  const [link, setLink] = useState('')
  // State of the address last loaded: a new address starts loading again
  const [load, setLoad] = useState<{ readonly url: string; readonly state: LoadState } | null>(null)
  const url = link.trim()
  const valid = isValidImageLink(url)
  const state: LoadState = load?.url === url ? load.state : 'LOADING'
  const showError = link.trim() !== '' && !valid

  const confirm = () => {
    if (valid && state === 'LOADED') onConfirm(url)
  }

  return (
    <Dialog
      title="Image depuis un lien"
      onDismiss={onDismiss}
      titleAction={<ImageHostingInfoButton />}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button variant="text" disabled={!valid || state !== 'LOADED'} onClick={confirm}>
            Valider
          </Button>
        </>
      }
    >
      <form
        className={styles.linkForm}
        onSubmit={(event) => {
          // The dialog is often opened from the form of a definition: that
          // form must not be sent too
          event.preventDefault()
          event.stopPropagation()
          confirm()
        }}
      >
        <TextField
          label="Adresse de l’image"
          type="url"
          placeholder="https://"
          value={link}
          onChange={setLink}
          isError={showError}
          supportingText={
            showError ? 'L’adresse doit commencer par https:// ou http://' : undefined
          }
        />
        {valid && (
          <>
            <img
              key={url}
              className={state === 'LOADED' ? styles.linkPreview : styles.linkPreviewHidden}
              src={url}
              alt="Aperçu de l’image"
              referrerPolicy="no-referrer"
              onLoad={() => setLoad({ url, state: 'LOADED' })}
              onError={() => setLoad({ url, state: 'FAILED' })}
            />
            {state === 'LOADING' && <p className={styles.hint}>Chargement de l’image…</p>}
            {state === 'FAILED' && (
              <p className={styles.error} role="alert">
                Impossible d’afficher cette image. Vérifie que l’adresse mène directement à une
                image.
              </p>
            )}
          </>
        )}
      </form>
    </Dialog>
  )
}
