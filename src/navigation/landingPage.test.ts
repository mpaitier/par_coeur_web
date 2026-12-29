import page from '../../landing/index.html?raw'
import robots from '../../public/robots.txt?raw'
import sitemap from '../../public/sitemap.xml?raw'
import { SIGNED_IN_KEY } from '../core/utils/signedInMark'
import { LANDING_PATH, Routes } from './routes'

const SITE = 'https://par-coeur-83.web.app'
const html = new DOMParser().parseFromString(page, 'text/html')

test('search engines find the landing page at a single address', () => {
  const address = `${SITE}${LANDING_PATH}`
  expect(html.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(address)
  expect(html.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(address)
  expect(sitemap).toContain(`<loc>${address}</loc>`)
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`)
})

test('the page has one title, a description and valid structured data', () => {
  expect(html.querySelectorAll('h1')).toHaveLength(1)
  expect(html.title).not.toBe('')
  const description = html.querySelector('meta[name=description]')?.getAttribute('content') ?? ''
  // Longer, Google cuts it
  expect(description.length).toBeGreaterThan(50)
  expect(description.length).toBeLessThanOrEqual(165)
  const data = html.querySelector('script[type="application/ld+json"]')?.textContent ?? ''
  expect(JSON.parse(data)).toMatchObject({ '@type': 'WebApplication', name: 'Par cœur' })
})

test('its links lead to screens their reader can open', () => {
  const open: string[] = [
    // For someone signed in
    Routes.home,
    Routes.signIn,
    Routes.signUp,
    Routes.accountDeletion,
    Routes.privacyPolicy,
  ]
  const links = [...html.querySelectorAll('a')].map((it) => it.getAttribute('href') ?? '')
  const inside = links.filter((it) => it.startsWith('/'))
  expect(inside).toContain(Routes.signUp)
  expect(inside.filter((it) => !open.includes(it))).toEqual([])
})

test('someone signed in stays on the page, with links to their courses', () => {
  const script = html.querySelector('script:not([type])')?.textContent ?? ''
  expect(script).toContain(`localStorage.getItem('${SIGNED_IN_KEY}')`)
  expect(script).not.toContain('location')
  const targets = (selector: string) =>
    [...html.querySelectorAll(selector)].map((it) => it.getAttribute('href'))
  expect(targets('.for-member')).toEqual([Routes.home, Routes.home, Routes.home])
  expect(targets('.for-visitor')).toEqual([Routes.signIn, Routes.signUp, Routes.signUp])
})
