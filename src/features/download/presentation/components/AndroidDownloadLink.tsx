import { useEffect, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { Icon } from '../../../../shared/components/Icon'

// Link to the Android app, opened in a new tab. It starts on the list of the
// releases (or the store) and becomes the page of the latest release as soon
// as GitHub gives it.
export function AndroidDownloadLink({ className }: { readonly className?: string | undefined }) {
  const { androidAppRepository } = useAppContainer()
  const [href, setHref] = useState(androidAppRepository.fallbackUrl)

  useEffect(() => {
    let active = true
    void androidAppRepository.latestDownloadUrl().then((url) => {
      if (active) setHref(url)
    })
    return () => {
      active = false
    }
  }, [androidAppRepository])

  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      <Icon name="android" />
      Télécharger pour Android
    </a>
  )
}
