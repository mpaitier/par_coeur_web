import { MarkdownText } from '../../../../shared/components/markdown/MarkdownText'
import termsOfUse from './termsOfUse.md?raw'

// The terms of use, the same Markdown text as res/raw/terms_of_use.md on
// Android
export function TermsText({ className }: { readonly className?: string }) {
  return <MarkdownText markdown={termsOfUse} className={className} />
}
