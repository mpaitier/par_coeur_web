import { MarkdownTextArea } from '../../../../shared/components/markdown/MarkdownTextArea'
import { TextField } from '../../../../shared/components/TextField'

interface DefinitionFieldsProps {
  readonly term: string
  readonly content: string
  readonly onTermChange: (term: string) => void
  readonly onContentChange: (content: string) => void
}

// Term and content of a definition, for the creation and the edition. The
// content is written in Markdown.
export function DefinitionFields({
  term,
  content,
  onTermChange,
  onContentChange,
}: DefinitionFieldsProps) {
  return (
    <>
      <TextField label="Terme" value={term} onChange={onTermChange} />
      <MarkdownTextArea label="Définition" value={content} onChange={onContentChange} />
    </>
  )
}
