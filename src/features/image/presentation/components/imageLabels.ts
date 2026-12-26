import { MAX_IMAGES_PER_ELEMENT, type ImageError } from '../../domain/entities/ElementImage'
import { MAX_SENT_PER_WEEK, MAX_STORED_IMAGES } from '../../domain/entities/ImageQuota'

export const WEEK_REACHED_MESSAGE = `Limite de ${MAX_SENT_PER_WEEK} images importées par semaine atteinte, elle repart à zéro lundi. En attendant, tu peux ajouter une image par lien.`
export const STORAGE_FULL_MESSAGE = `Limite de ${MAX_STORED_IMAGES} images stockées atteinte. Retire des images dont tu ne te sers plus, ou ajoute celle-ci par lien.`

// Same texts as the image_error_* strings of the app
export function imageErrorMessage(error: ImageError): string {
  switch (error) {
    case 'WEEK_REACHED':
      return WEEK_REACHED_MESSAGE
    case 'STORAGE_FULL':
      return STORAGE_FULL_MESSAGE
    case 'TOO_MANY':
      return `${MAX_IMAGES_PER_ELEMENT} images au maximum par élément.`
    case 'NETWORK':
      return 'Les images n’ont pas pu être envoyées. Vérifie ta connexion et réessaie.'
    case 'UNREADABLE':
      return 'Une des images choisies ne peut pas être lue.'
  }
}
