import { markdownToPlainText } from '../../../../core/markdown/markdown'
import { blanksOf, type BlankPageResult, type Exercise } from '../entities/Exercise'
import { isCorrectAnswer } from './textAnalysis'
import { diffCharacters } from './textDiff'

// Indexes of the blanks filled correctly; the exercise is passed when all are
export function correctBlanks(
  exercise: Exercise,
  answers: ReadonlyMap<number, string>,
): Set<number> {
  return new Set(
    blanksOf(exercise)
      .filter((blank) => isCorrectAnswer(blank.answer, answers.get(blank.index) ?? ''))
      .map((blank) => blank.index),
  )
}

const cleanText = (text: string): string => markdownToPlainText(text.replace(/\r\n/g, '\n')).trim()

// A blank page must match the definition character by character. Only the
// spaces at both ends, the kind of line breaks and the Markdown are ignored:
// on both sides, the formatting is removed before comparing.
export function checkBlankPage(content: string, written: string): BlankPageResult {
  return { segments: diffCharacters(cleanText(content), cleanText(written)) }
}
