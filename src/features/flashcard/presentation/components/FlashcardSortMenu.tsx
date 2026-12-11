import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import {
  FLASHCARD_SORT_ORDERS,
  type FlashcardSort,
  type FlashcardSortOrder,
} from '../../domain/entities/FlashcardSort'

const LABELS: Record<FlashcardSortOrder, string> = {
  QUESTION: 'Ordre alphabétique',
  CREATION: 'Récemment ajoutées',
  LAST_RESULT: 'Dernier résultat',
}

// Read by screen readers next to the arrow: [ascending, descending]
const DIRECTIONS: Record<FlashcardSortOrder, readonly [string, string]> = {
  QUESTION: ['de A à Z', 'de Z à A'],
  CREATION: ['les plus anciennes d’abord', 'les plus récentes d’abord'],
  LAST_RESULT: ['les fausses d’abord', 'les vraies d’abord'],
}

// Sort button of the flashcards tab, like FlashcardSortMenu.kt. The order used
// shows its direction with an arrow (up when ascending); picking it again
// flips it and keeps the menu open to show the change.
export function FlashcardSortMenu({
  sort,
  onSelect,
}: {
  readonly sort: FlashcardSort
  readonly onSelect: (order: FlashcardSortOrder) => void
}) {
  return (
    <ActionsMenu
      icon="sort"
      label="Trier les flashcards"
      actions={FLASHCARD_SORT_ORDERS.map((order) => {
        const selected = order === sort.order
        return {
          label: LABELS[order],
          selected,
          onSelect: () => onSelect(order),
          ...(selected && {
            trailingIcon: sort.ascending ? ('arrowUp' as const) : ('arrowDown' as const),
            trailingLabel: DIRECTIONS[order][sort.ascending ? 0 : 1],
            keepOpen: true,
          }),
        }
      })}
    />
  )
}
