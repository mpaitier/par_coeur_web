// Same values as ThemeMode.kt; SYSTEM follows the browser or the computer
export const THEME_MODES = ['SYSTEM', 'LIGHT', 'DARK'] as const
export type ThemeMode = (typeof THEME_MODES)[number]
