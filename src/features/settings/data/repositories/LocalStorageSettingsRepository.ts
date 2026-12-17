import {
  DEFAULT_FAB_POSITIONS,
  type FabId,
  type FabPosition,
} from '../../domain/entities/FabPosition'
import {
  DEFAULT_FLASHCARD_SORT,
  FLASHCARD_SORT_ORDERS,
  type FlashcardSort,
} from '../../../flashcard/domain/entities/FlashcardSort'
import { THEME_MODES, type ThemeMode } from '../../domain/entities/ThemeMode'
import type { SettingsRepository } from '../../domain/repositories/SettingsRepository'

// Stored as text, the name of the value, like SettingsModel.kt
const THEME_KEY = 'theme_mode'
// Stored as JSON, one place per button:
// {"add":{"side":"LEFT","bottom":120},"exercise":{...}}. The site only: the
// app has no floating buttons to move.
const FAB_POSITIONS_KEY = 'fab_positions'
// Stored as JSON, like FlashcardSortModel.kt: {"order":"CREATION","ascending":false}
const FLASHCARD_SORT_KEY = 'flashcard_sort'

// Stored as JSON, the folded groups of each course: {"course-1":["t1",""]}.
// The site only: the app shows its chapters in one list.
const FOLDED_TEACHER_GROUPS_KEY = 'folded_teacher_groups'

export class LocalStorageSettingsRepository implements SettingsRepository {
  readonly #storage: Storage

  constructor(storage: Storage) {
    this.#storage = storage
  }

  getThemeMode(): ThemeMode {
    try {
      const stored = this.#storage.getItem(THEME_KEY)
      return THEME_MODES.find((mode) => mode === stored) ?? 'SYSTEM'
    } catch {
      return 'SYSTEM'
    }
  }

  setThemeMode(mode: ThemeMode): void {
    try {
      this.#storage.setItem(THEME_KEY, mode)
    } catch {
      // The choice then only lasts until the page is closed
    }
  }

  getFabPosition(id: FabId): FabPosition {
    const stored = this.#readFabPositions()[id]
    if (typeof stored !== 'object' || stored === null) return DEFAULT_FAB_POSITIONS[id]
    const { side, bottom } = stored as Record<string, unknown>
    if ((side !== 'LEFT' && side !== 'RIGHT') || typeof bottom !== 'number') {
      return DEFAULT_FAB_POSITIONS[id]
    }
    return { side, bottom: Math.max(0, bottom) }
  }

  setFabPosition(id: FabId, position: FabPosition): void {
    try {
      const positions = { ...this.#readFabPositions(), [id]: position }
      this.#storage.setItem(FAB_POSITIONS_KEY, JSON.stringify(positions))
    } catch {
      // The button then goes back to its place when the page is reloaded
    }
  }

  getFlashcardSort(): FlashcardSort {
    try {
      const stored: unknown = JSON.parse(this.#storage.getItem(FLASHCARD_SORT_KEY) ?? 'null')
      if (typeof stored !== 'object' || stored === null) return DEFAULT_FLASHCARD_SORT
      const { order, ascending } = stored as Record<string, unknown>
      const known = FLASHCARD_SORT_ORDERS.find((it) => it === order)
      // An unknown order is read as the default sort
      return known && typeof ascending === 'boolean'
        ? { order: known, ascending }
        : DEFAULT_FLASHCARD_SORT
    } catch {
      return DEFAULT_FLASHCARD_SORT
    }
  }

  setFlashcardSort(sort: FlashcardSort): void {
    try {
      this.#storage.setItem(FLASHCARD_SORT_KEY, JSON.stringify(sort))
    } catch {
      // The choice then only lasts until the page is closed
    }
  }

  getFoldedTeacherGroups(courseId: string): ReadonlySet<string> {
    const stored = this.#readObject(FOLDED_TEACHER_GROUPS_KEY)[courseId]
    return new Set(
      Array.isArray(stored) ? stored.filter((it): it is string => typeof it === 'string') : [],
    )
  }

  setFoldedTeacherGroups(courseId: string, teacherIds: ReadonlySet<string>): void {
    try {
      const groups = this.#readObject(FOLDED_TEACHER_GROUPS_KEY)
      // A course with every group open takes no room
      if (teacherIds.size === 0) delete groups[courseId]
      else groups[courseId] = [...teacherIds]
      this.#storage.setItem(FOLDED_TEACHER_GROUPS_KEY, JSON.stringify(groups))
    } catch {
      // The groups then open again when the page is reloaded
    }
  }

  #readFabPositions(): Record<string, unknown> {
    return this.#readObject(FAB_POSITIONS_KEY)
  }

  #readObject(key: string): Record<string, unknown> {
    try {
      const stored: unknown = JSON.parse(this.#storage.getItem(key) ?? 'null')
      return typeof stored === 'object' && stored !== null
        ? (stored as Record<string, unknown>)
        : {}
    } catch {
      return {}
    }
  }
}
