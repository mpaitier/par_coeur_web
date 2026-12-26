import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { IconButton } from '../../../../shared/components/IconButton'
import { MAX_SENT_PER_WEEK } from '../../domain/entities/ImageQuota'
import styles from './Images.module.css'

const TITLE = 'Héberger une image et coller son lien'

// (i) button next to the images: explains how to put an image on a free host
// and paste its link, which does not count in the limit of imported images.
// Same texts as ImageHostingInfo.kt.
export function ImageHostingInfoButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <IconButton
        icon="info"
        label={TITLE}
        className={styles.info}
        data-no-autofocus
        onClick={() => setOpen(true)}
      />
      {open && (
        <Dialog
          title={TITLE}
          onDismiss={() => setOpen(false)}
          actions={
            <Button variant="text" onClick={() => setOpen(false)}>
              Compris
            </Button>
          }
        >
          <p className={styles.infoText}>
            Les images importées depuis l’appareil sont limitées à {MAX_SENT_PER_WEEK} par semaine.
            Une image ajoutée par un lien ne compte pas : envoie-la sur un hébergeur gratuit, puis
            colle son lien direct ici.
          </p>
          <p className={styles.infoText}>
            <a href="https://postimages.org" target="_blank" rel="noreferrer">
              Postimages
            </a>{' '}
            : sans compte. Envoie l’image, puis copie le « lien direct ».
          </p>
          <p className={styles.infoText}>
            <a href="https://imgbb.com" target="_blank" rel="noreferrer">
              ImgBB
            </a>{' '}
            : sans compte non plus. Après l’envoi, choisis les liens directs dans la liste des codes
            et copie le lien.
          </p>
          <p className={styles.hint}>
            Le lien doit mener à l’image elle-même (il finit souvent par .jpg ou .png), pas à la
            page qui l’affiche. Une image hébergée ainsi est visible par toute personne qui a son
            lien.
          </p>
        </Dialog>
      )}
    </>
  )
}
