import { ICONS, type IconName } from './icons'

// A Material icon in the current text color, hidden from screen readers: the
// button or the text next to it says what it does
export function Icon({ name, size = 24 }: { readonly name: IconName; readonly size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      {ICONS[name].map((d) => (
        <path key={d} fill="currentColor" d={d} />
      ))}
    </svg>
  )
}
