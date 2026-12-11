import {
  MAX_IMAGES_PER_ELEMENT,
  MAX_UPLOADS_PER_USER,
  type ImageError,
} from '../../domain/entities/ElementImage'

// Same texts as the image_error_* strings of the app
export function imageErrorMessage(error: ImageError): string {
  switch (error) {
    case 'QUOTA_REACHED':
      return `Limite de ${MAX_UPLOADS_PER_USER} images importées atteinte. Remplace une image importée par un lien.`
    case 'TOO_MANY':
      return `${MAX_IMAGES_PER_ELEMENT} images au maximum par élément.`
    case 'NETWORK':
      return 'Les images n’ont pas pu être envoyées. Vérifie ta connexion et réessaie.'
    case 'UNREADABLE':
      return 'Une des images choisies ne peut pas être lue.'
  }
}
