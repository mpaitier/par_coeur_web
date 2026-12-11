import { MarkdownTextArea } from '../../../../shared/components/markdown/MarkdownTextArea'
import { TextArea } from '../../../../shared/components/TextArea'

interface FlashcardFieldsProps {
  readonly question: string
  readonly answer: string
  readonly onQuestionChange: (question: string) => void
  readonly onAnswerChange: (answer: string) => void
}

// Question and answer of a flashcard, for the creation and the edition. The
// answer is written in Markdown.
export function FlashcardFields({
  question,
  answer,
  onQuestionChange,
  onAnswerChange,
}: FlashcardFieldsProps) {
  return (
    <>
      <TextArea label="Question" rows={3} value={question} onChange={onQuestionChange} />
      <MarkdownTextArea label="Réponse" rows={4} value={answer} onChange={onAnswerChange} />
    </>
  )
}
