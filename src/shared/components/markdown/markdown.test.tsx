import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MarkdownText } from './MarkdownText'
import { MarkdownTextArea } from './MarkdownTextArea'

function Field({ initial = '' }: { readonly initial?: string }) {
  const [value, setValue] = useState(initial)
  return <MarkdownTextArea label="Définition" value={value} onChange={setValue} />
}

test('the toolbar shows while the field has the focus, and keeps the focus in the text', async () => {
  const user = userEvent.setup()
  render(<Field initial="un mot ici" />)
  const field = screen.getByLabelText<HTMLTextAreaElement>('Définition')
  expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()

  await user.click(field)
  field.setSelectionRange(3, 6)
  await user.click(screen.getByRole('button', { name: 'Gras' }))

  expect(field).toHaveValue('un **mot** ici')
  expect(field).toHaveFocus()
  expect([field.selectionStart, field.selectionEnd]).toEqual([5, 8])
  expect(screen.getByRole('toolbar', { name: 'Mise en forme' })).toBeInTheDocument()
})

test('a line break after a list item starts the next one', async () => {
  const user = userEvent.setup()
  render(<Field />)
  const field = screen.getByLabelText('Définition')

  await user.type(field, '1. ATP{Enter}ADP{Enter}{Enter}fin')

  expect(field).toHaveValue('1. ATP\n2. ADP\nfin')
})

test('the preview shows the formatted text', async () => {
  const user = userEvent.setup()
  render(<Field initial={'**Volt** : unité\n- tension'} />)

  await user.click(screen.getByRole('tab', { name: 'Aperçu' }))

  expect(screen.queryByLabelText('Définition')).not.toBeInTheDocument()
  expect(screen.getByText('Volt').tagName).toBe('STRONG')
  expect(within(screen.getByRole('list')).getByRole('listitem')).toHaveTextContent('tension')

  await user.click(screen.getByRole('tab', { name: 'Écrire' }))
  expect(screen.getByLabelText('Définition')).toHaveFocus()
})

test('links open in a new tab, or only show their text when turned off', () => {
  const { rerender } = render(<MarkdownText markdown="[Wikipédia](https://fr.wikipedia.org)" />)
  expect(screen.getByRole('link', { name: 'Wikipédia' })).toHaveAttribute('target', '_blank')

  rerender(<MarkdownText markdown="[Wikipédia](https://fr.wikipedia.org)" links={false} />)
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  expect(screen.getByText('Wikipédia')).toBeInTheDocument()
})

test('tasks show whether they are done', () => {
  render(<MarkdownText markdown={'- [x] lu\n- [ ] appris'} />)
  expect(screen.getByRole('img', { name: 'Fait' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'À faire' })).toBeInTheDocument()
})
