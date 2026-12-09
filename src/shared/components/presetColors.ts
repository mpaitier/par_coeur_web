import { argb, type ArgbColor } from '../../core/utils/color'

// The 12 colors offered everywhere a color is chosen, same as Android
export const PRESET_COLORS: readonly ArgbColor[] = [
  0xf44336, 0xe91e63, 0x9c27b0, 0x673ab7, 0x3f51b5, 0x2196f3, 0x00bcd4, 0x009688, 0x4caf50,
  0xcddc39, 0xffc107, 0xff9800,
].map(argb)
