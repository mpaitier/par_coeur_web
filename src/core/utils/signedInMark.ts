// Tells the landing page, which has no Firebase, that someone is signed in on
// this browser: it then opens the app at once. The key is also written in
// landing/index.html.
export const SIGNED_IN_KEY = 'signed_in'

export function markSignedIn(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN_KEY, '1')
    else localStorage.removeItem(SIGNED_IN_KEY)
  } catch {
    // Storage refused by the browser: the landing page shows, nothing else
  }
}
