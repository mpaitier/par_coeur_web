import { isEmailFormatValid } from './authValidation'

test.each(['marie@example.com', 'a.b@c.fr', 'x@sub.domain.org'])('accepts %s', (email) => {
  expect(isEmailFormatValid(email)).toBe(true)
})

test.each([
  '',
  'marie',
  '@example.com',
  'a@b@c.fr',
  'marie@example',
  'marie@.fr',
  'a@b.fr.',
  'a b@c.fr',
])('refuses "%s"', (email) => {
  expect(isEmailFormatValid(email)).toBe(false)
})
