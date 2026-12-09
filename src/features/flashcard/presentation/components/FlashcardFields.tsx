import { TextArea } from '../../../../shared/components/TextArea'

interface FlashcardFieldsProps {
  readonly question: string
  readonly answer: string
  readonly onQuestionChange: (question: string) => void
  readonly onAnswerChange: (answer: string) => void
}

// Question and answer of a flashcard, for the creation and the edition
export function FlashcardFields({
  question,
  answer,
  onQuestionChange,
  onAnswerChange,
}: FlashcardFieldsProps) {
  return (
    <>
      <TextArea label="Question" rows={3} value={question} onChange={onQuestionChange} />
      <TextArea label="Réponse" rows={4} value={answer} onChange={onAnswerChange} />
    </>
  )
}
