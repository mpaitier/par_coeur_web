import { courseMapping } from '../../course/data/models/CourseModel'
import { LocalStorageLastPlaceRepository } from './repositories/LocalStorageLastPlaceRepository'
import { yearMapping } from './models/YearModel'

test('a year document with unknown or missing values falls back to the defaults', () => {
  expect(yearMapping.read('y', { level: 'SIXTH', color: 12, createdAt: 3 })).toEqual({
    id: 'y',
    level: 'FIRST',
    naming: 'DEGREE',
    color: 12,
    periodType: 'SEMESTER',
    createdAt: 3,
  })
})

test('a year is written with the same fields as YearModel.kt', () => {
  const year = yearMapping.read('y', {
    level: 'FIFTH',
    naming: 'YEAR',
    color: -1,
    periodType: 'TRIMESTER',
    createdAt: 9,
  })
  expect(year && yearMapping.write(year)).toEqual({
    id: 'y',
    level: 'FIFTH',
    naming: 'YEAR',
    color: -1,
    periodType: 'TRIMESTER',
    createdAt: 9,
  })
})

test('an old course without year reads as unplaced', () => {
  expect(courseMapping.read('c', { name: 'Maths' })).toMatchObject({ yearId: '', period: 0 })
})

test('the last place survives only when readable', () => {
  const repository = new LocalStorageLastPlaceRepository(localStorage)
  expect(repository.get()).toBeNull()
  repository.set({ yearId: 'y', period: 2 })
  expect(repository.get()).toEqual({ yearId: 'y', period: 2 })
  localStorage.setItem('last_place', '{"yearId":3}')
  expect(repository.get()).toBeNull()
})
