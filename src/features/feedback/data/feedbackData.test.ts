import { describeBrowser } from './browserInfo'
import { feedbackMapping } from './models/FeedbackModel'

test('the document holds only the fields accepted by the Firestore rules', () => {
  const fields = feedbackMapping.write({
    id: 'f-1',
    type: 'BUG',
    subject: 'Objet',
    message: 'Message',
    contactEmail: '',
    device: { appVersion: 'site web 0.1.0', androidVersion: '', device: 'Chrome 140 · Windows' },
    createdAt: 5,
  })
  // firestore.rules of the Android repository, match /feedback/{feedbackId}
  // (ownerId is added by the store)
  expect(Object.keys(fields).sort()).toEqual(
    [
      'id',
      'type',
      'subject',
      'message',
      'contactEmail',
      'appVersion',
      'androidVersion',
      'device',
      'createdAt',
    ].sort(),
  )
  expect(feedbackMapping.read('f-1', fields)).toEqual(
    expect.objectContaining({ type: 'BUG', subject: 'Objet' }),
  )
  expect(feedbackMapping.read('f-2', { ...fields, type: 'PRAISE' })).toBeNull()
})

test('the browser and the system are read from the user agent', () => {
  expect(
    describeBrowser(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    ),
  ).toBe('Chrome 140 · Windows')
  expect(
    describeBrowser(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0',
    ),
  ).toBe('Edge 140 · Windows')
  expect(
    describeBrowser('Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0'),
  ).toBe('Firefox 150 · Linux')
  expect(
    describeBrowser(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1',
    ),
  ).toBe('Safari 19 · iOS')
  expect(
    describeBrowser(
      'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
    ),
  ).toBe('Chrome 140 · Android')
  expect(describeBrowser('curl/8.0')).toBe('curl/8.0')
})
