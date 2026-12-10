import logo from '../../assets/logo-par-coeur.webp'
import styles from './AppLogo.module.css'

// The logo of the app, the same picture as on Android (logo_par_coeur). Its
// outline is black, so on the dark theme it sits on a light round badge.
export function AppLogo({ size = 32 }: { readonly size?: number }) {
  return (
    <span className={styles.badge} style={{ width: size, height: size }}>
      <img src={logo} alt="" className={styles.image} />
    </span>
  )
}
