import { argb, fromHsv, parseHexColor, toHexColor, toHsv } from '../../core/utils/color'
import { LocalStorageRecentColorRepository } from './data/repositories/LocalStorageRecentColorRepository'
import { AddRecentColorUseCase } from './domain/usecases/RecentColorUseCases'

describe('colors', () => {
  test('ARGB integers are signed, like Kotlin Int', () => {
    expect(argb(0x3f51b5)).toBe(-12627531)
    expect(toHexColor(-12627531)).toBe('#3F51B5')
  })

  test('hex codes are read with or without #', () => {
    expect(parseHexColor('#f44336')).toBe(argb(0xf44336))
    expect(parseHexColor(' F44336 ')).toBe(argb(0xf44336))
    expect(parseHexColor('#F4433')).toBeNull()
    expect(parseHexColor('red')).toBeNull()
  })

  test.each([0xf44336, 0x3f51b5, 0x4caf50, 0xffffff, 0x000000, 0xffc107])(
    'HSV round trip of %s',
    (rgb) => {
      expect(fromHsv(toHsv(argb(rgb)))).toBe(argb(rgb))
    },
  )
})

describe('recent colors', () => {
  test('a color moves to the front and only 12 are kept', () => {
    localStorage.clear()
    const repository = new LocalStorageRecentColorRepository(localStorage)
    const add = new AddRecentColorUseCase(repository)
    for (let i = 0; i < 14; i++) add.execute(i)
    add.execute(5)
    const colors = repository.getRecentColors()
    expect(colors).toHaveLength(12)
    expect(colors.slice(0, 3)).toEqual([5, 13, 12])
  })

  test('unreadable storage gives no colors', () => {
    localStorage.setItem('recent_colors', 'not json')
    expect(new LocalStorageRecentColorRepository(localStorage).getRecentColors()).toEqual([])
  })
})
