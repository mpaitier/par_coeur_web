import { markdownToPlainText } from '../../../../core/markdown/markdown'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Exercise, ExerciseKind, ExercisePart } from '../entities/Exercise'
import { isHalfway, nextLevel, type LearningLevel } from '../entities/LearningLevel'
import { shuffled, type RandomSource } from './random'
import { isImportantWord, tokenize } from './textAnalysis'

// Few blanks: a quarter of the important words. Many blanks: half of them.
const FEW_BLANKS_SHARE = 0.25
const MANY_BLANKS_SHARE = 0.5
const FEW_BLANKS_MINIMUM = 1
const MANY_BLANKS_MINIMUM = 2

function exerciseKind(target: LearningLevel): ExerciseKind {
  switch (target) {
    case 'NOT_STARTED':
    case 'LEVEL_1_FEW_BLANKS':
    case 'LEVEL_1_MANY_BLANKS':
      return 'PLACE_WORDS'
    case 'LEVEL_2_FEW_BLANKS':
    case 'LEVEL_2_MANY_BLANKS':
      return 'FIRST_LETTER'
    case 'LEVEL_3_FEW_BLANKS':
    case 'LEVEL_3_MANY_BLANKS':
      return 'EMPTY_BLANKS'
    case 'LEVEL_4':
      return 'BLANK_PAGE'
  }
}

function clozeParts(content: string, manyBlanks: boolean, random: RandomSource): ExercisePart[] {
  const tokens = tokenize(content)
  const wordIndexes = tokens.flatMap((token, index) => (token.isWord ? [index] : []))
  // A text made only of short or common words still gets blanks
  const important = wordIndexes.filter((index) => isImportantWord(tokens[index]?.text ?? ''))
  const candidates = important.length > 0 ? important : wordIndexes
  const share = manyBlanks ? MANY_BLANKS_SHARE : FEW_BLANKS_SHARE
  const minimum = manyBlanks ? MANY_BLANKS_MINIMUM : FEW_BLANKS_MINIMUM
  const count = Math.min(
    Math.max(Math.round(candidates.length * share), minimum),
    candidates.length,
  )
  const hidden = new Set(shuffled(candidates, random).slice(0, count))

  let blankIndex = 0
  return tokens.map((token, index) =>
    hidden.has(index)
      ? { type: 'BLANK', index: blankIndex++, answer: token.text }
      : { type: 'TEXT', text: token.text },
  )
}

// Builds the exercise of the next step of a definition. Once the definition is
// learned, the blank page is offered again as training. The blanks are made in
// the plain text: the Markdown of the definition plays no part in the
// exercises. Same as BuildExerciseUseCase.kt.
export function buildExercise(
  definition: Definition,
  random: RandomSource = Math.random,
): Exercise {
  const target = nextLevel(definition.level) ?? 'LEVEL_4'
  const kind = exerciseKind(target)
  const parts =
    kind === 'BLANK_PAGE'
      ? []
      : clozeParts(markdownToPlainText(definition.content), !isHalfway(target), random)
  const answers = parts.flatMap((part) => (part.type === 'BLANK' ? [part.answer] : []))
  return {
    definitionId: definition.id,
    term: definition.term,
    content: definition.content,
    targetLevel: target,
    kind,
    parts,
    choices: kind === 'PLACE_WORDS' ? shuffled(answers, random) : [],
    images: definition.images,
  }
}
