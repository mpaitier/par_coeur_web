import type { ArgbColor } from '../utils/color'

// Colors of the site built from the hue of a course only, like
// CourseColorScheme.kt: the saturation and the lightness are the same for
// every course, so two shades of purple give the same theme. Each role gets
// the lightness it expects; the error and amber colors of the site are kept.
// Returns the CSS variables of theme.css to replace.

const GREY_SATURATION = 0.08
const ACCENT_SATURATION = 0.55
const SECONDARY_RATIO = 0.4
const NEUTRAL_SATURATION = 0.16

function hueAndSaturation(color: ArgbColor): { hue: number; saturation: number } {
  const r = ((color >> 16) & 0xff) / 255
  const g = ((color >> 8) & 0xff) / 255
  const b = (color & 0xff) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (delta === 0) return { hue: 0, saturation: 0 }
  const lightness = (max + min) / 2
  const saturation = delta / (1 - Math.abs(2 * lightness - 1))
  let hue: number
  if (max === r) hue = ((g - b) / delta) % 6
  else if (max === g) hue = (b - r) / delta + 2
  else hue = (r - g) / delta + 4
  return { hue: (hue * 60 + 360) % 360, saturation }
}

const hsl = (hue: number, saturation: number, lightness: number): string =>
  `hsl(${hue.toFixed(1)} ${(saturation * 100).toFixed(1)}% ${(lightness * 100).toFixed(1)}%)`

export function courseColorScheme(color: ArgbColor, isDark: boolean): Record<string, string> {
  const { hue, saturation } = hueAndSaturation(color)
  // A grey course has no real hue: its theme stays grey
  const grey = saturation < GREY_SATURATION
  const accent = grey ? 0 : ACCENT_SATURATION
  const neutral = grey ? 0 : NEUTRAL_SATURATION
  const secondary = accent * SECONDARY_RATIO
  const tone = (lightness: number, sat = accent) => hsl(hue, sat, lightness)

  return isDark
    ? {
        '--rose': tone(0.75),
        '--on-rose': tone(0.18),
        '--rose-container': tone(0.3),
        '--on-rose-container': tone(0.9),
        '--mauve': tone(0.75, secondary),
        '--on-mauve': tone(0.18, secondary),
        '--surface': tone(0.07, neutral),
        '--on-surface': tone(0.9, neutral),
        '--surface-variant': tone(0.25, neutral),
        '--on-surface-variant': tone(0.8, neutral),
        '--outline': tone(0.6, neutral),
        '--outline-variant': tone(0.3, neutral),
        '--surface-container-lowest': tone(0.04, neutral),
        '--surface-container-low': tone(0.09, neutral),
        '--surface-container': tone(0.11, neutral),
        '--surface-container-high': tone(0.14, neutral),
      }
    : {
        '--rose': tone(0.4),
        '--on-rose': '#ffffff',
        '--rose-container': tone(0.88),
        '--on-rose-container': tone(0.15),
        '--mauve': tone(0.4, secondary),
        '--on-mauve': '#ffffff',
        '--surface': tone(0.98, neutral),
        '--on-surface': tone(0.11, neutral),
        '--surface-variant': tone(0.9, neutral),
        '--on-surface-variant': tone(0.3, neutral),
        '--outline': tone(0.5, neutral),
        '--outline-variant': tone(0.8, neutral),
        '--surface-container-lowest': '#ffffff',
        '--surface-container-low': tone(0.96, neutral),
        '--surface-container': tone(0.94, neutral),
        '--surface-container-high': tone(0.92, neutral),
      }
}
