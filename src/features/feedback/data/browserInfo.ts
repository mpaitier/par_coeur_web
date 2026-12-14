import type { DeviceInfo } from '../domain/entities/Feedback'

// Browsers and systems, the most specific first: Edge and Opera also say
// Chrome, Chrome also says Safari, Android also says Linux
const BROWSERS: readonly [string, RegExp][] = [
  ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
  ['Opera', /OPR\/(\d+)/],
  ['Samsung Internet', /SamsungBrowser\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /Version\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari/],
]

const SYSTEMS: readonly [string, RegExp][] = [
  ['Android', /Android/],
  ['iOS', /iPhone|iPad|iPod/],
  ['Windows', /Windows/],
  ['macOS', /Mac OS X|Macintosh/],
  ['ChromeOS', /CrOS/],
  ['Linux', /Linux/],
]

// "Chrome 140 · Windows" from the user agent of the browser, or the user
// agent itself when nothing is recognised
export function describeBrowser(userAgent: string): string {
  const browser = BROWSERS.map(([name, pattern]) => {
    const match = pattern.exec(userAgent)
    return match ? `${name} ${match[1] ?? ''}`.trim() : null
  }).find((it) => it !== null)
  const system = SYSTEMS.find(([, pattern]) => pattern.test(userAgent))?.[0]
  if (!browser && !system) return userAgent.slice(0, 200)
  return [browser ?? 'Navigateur inconnu', system].filter(Boolean).join(' · ')
}

// Sent with each feedback: the version of the site, and the browser instead
// of the phone
export const browserDeviceInfo = (userAgent: string): DeviceInfo => ({
  appVersion: `site web ${PAR_COEUR_VERSION}`,
  androidVersion: '',
  device: describeBrowser(userAgent),
})
