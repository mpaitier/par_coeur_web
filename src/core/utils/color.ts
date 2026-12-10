// Colors are stored like on Android: a 32-bit ARGB integer, signed (Kotlin
// Int). 0xFF3F51B5 is stored as -12627531.
export type ArgbColor = number

const RGB_MASK = 0xffffff
const HEX_COLOR = /^#?[0-9A-Fa-f]{6}$/

// Opaque color from its red, green and blue parts, as a signed integer
export const argb = (rgb: number): ArgbColor => 0xff000000 | (rgb & RGB_MASK) | 0

// "#RRGGBB" for an ARGB color, also usable in CSS
export const toHexColor = (color: ArgbColor): string =>
  '#' + ((color >>> 0) & RGB_MASK).toString(16).padStart(6, '0').toUpperCase()

// ARGB color for "#RRGGBB" or "RRGGBB", null when the text is not a valid code
export function parseHexColor(text: string): ArgbColor | null {
  const trimmed = text.trim()
  if (!HEX_COLOR.test(trimmed)) return null
  return argb(parseInt(trimmed.replace('#', ''), 16))
}

// Hue from 0 to 360, saturation and brightness from 0 to 1, like Android's
// Color.HSVToColor and Color.colorToHSV
export interface Hsv {
  readonly hue: number
  readonly saturation: number
  readonly brightness: number
}

export function toHsv(color: ArgbColor): Hsv {
  const r = ((color >>> 16) & 0xff) / 255
  const g = ((color >>> 8) & 0xff) / 255
  const b = (color & 0xff) / 255
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  let hue = 0
  if (delta !== 0) {
    if (max === r) hue = 60 * (((g - b) / delta) % 6)
    else if (max === g) hue = 60 * ((b - r) / delta + 2)
    else hue = 60 * ((r - g) / delta + 4)
  }
  if (hue < 0) hue += 360
  return { hue, saturation: max === 0 ? 0 : delta / max, brightness: max }
}

export function fromHsv({ hue, saturation, brightness }: Hsv): ArgbColor {
  const c = brightness * saturation
  const h = (((hue % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((h % 2) - 1))
  const [r, g, b] =
    h < 1
      ? [c, x, 0]
      : h < 2
        ? [x, c, 0]
        : h < 3
          ? [0, c, x]
          : h < 4
            ? [0, x, c]
            : h < 5
              ? [x, 0, c]
              : [c, 0, x]
  const m = brightness - c
  const channel = (value: number) => Math.round((value + m) * 255)
  return argb((channel(r) << 16) | (channel(g) << 8) | channel(b))
}

// Relative luminance above one half: dark text reads better on it, like
// Color.luminance() > 0.5 on Android
export function isLightColor(color: ArgbColor): boolean {
  const channel = (shift: number): number => {
    const value = ((color >> shift) & 0xff) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0) > 0.5
}
