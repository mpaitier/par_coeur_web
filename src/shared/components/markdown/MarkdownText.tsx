import { useMemo, type ReactNode } from 'react'
import {
  parseMarkdown,
  type MarkdownBlock,
  type MarkdownInline,
  type MarkdownListItem,
} from '../../../core/markdown/markdown'
import { Icon } from '../Icon'
import styles from './MarkdownText.module.css'

interface MarkdownTextProps {
  readonly markdown: string
  readonly className?: string | undefined
  // Off when the text sits inside a button or a link, where a link cannot go:
  // the links then only show their text
  readonly links?: boolean
}

// Shows a text written in Markdown, styled like GitHub comments: bold headings
// (the first two underlined), quotes with a bar on the left, code on a grey
// background, read-only checkboxes for tasks. Links open in a new tab. Same
// as MarkdownText.kt. Headings are not page headings: they do not change the
// outline of the screen.
export function MarkdownText({ markdown, className, links = true }: MarkdownTextProps) {
  const blocks = useMemo(() => parseMarkdown(markdown), [markdown])
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <Blocks blocks={blocks} links={links} />
    </div>
  )
}

function Blocks({
  blocks,
  links,
}: {
  readonly blocks: readonly MarkdownBlock[]
  readonly links: boolean
}) {
  return (
    <>
      {groupLists(blocks).map((group, index) =>
        Array.isArray(group) ? (
          <div key={index} role="list" className={styles.list}>
            {group.map((item, itemIndex) => (
              <ListItem key={itemIndex} item={item} links={links} />
            ))}
          </div>
        ) : (
          <Block key={index} block={group} links={links} />
        ),
      )}
    </>
  )
}

// Items following each other stay close together: one group per list
function groupLists(blocks: readonly MarkdownBlock[]): (MarkdownBlock | MarkdownListItem[])[] {
  const groups: (MarkdownBlock | MarkdownListItem[])[] = []
  for (const block of blocks) {
    const last = groups.at(-1)
    if (block.type === 'LIST_ITEM') {
      if (Array.isArray(last)) last.push(block)
      else groups.push([block])
    } else {
      groups.push(block)
    }
  }
  return groups
}

function Block({ block, links }: { readonly block: MarkdownBlock; readonly links: boolean }) {
  switch (block.type) {
    case 'HEADING':
      return (
        <p className={`${styles.heading} ${styles[`h${Math.min(block.level, 4)}`] ?? ''}`}>
          {inlines(block.inlines, links)}
        </p>
      )
    case 'PARAGRAPH':
      return <p className={styles.paragraph}>{inlines(block.inlines, links)}</p>
    case 'QUOTE':
      return (
        <blockquote className={styles.quote}>
          <Blocks blocks={block.blocks} links={links} />
        </blockquote>
      )
    case 'CODE_BLOCK':
      return (
        <pre className={styles.codeBlock}>
          <code>{block.code}</code>
        </pre>
      )
    case 'LIST_ITEM':
      return (
        <div role="list" className={styles.list}>
          <ListItem item={block} links={links} />
        </div>
      )
    case 'RULE':
      return <hr className={styles.rule} />
  }
}

function ListItem({ item, links }: { readonly item: MarkdownListItem; readonly links: boolean }) {
  const marker =
    item.kind === 'TASK' ? (
      <span
        role="img"
        aria-label={item.checked ? 'Fait' : 'À faire'}
        className={item.checked ? `${styles.task} ${styles.done}` : styles.task}
      >
        <Icon name={item.checked ? 'checkBox' : 'checkBoxBlank'} size={18} />
      </span>
    ) : item.kind === 'NUMBERED' ? (
      item.marker
    ) : item.depth % 2 === 0 ? (
      '•'
    ) : (
      '◦'
    )
  return (
    <div role="listitem" className={styles.item} style={{ marginLeft: `${item.depth * 1.25}em` }}>
      <span className={styles.marker}>{marker}</span>
      <span className={styles.itemText}>{inlines(item.inlines, links)}</span>
    </div>
  )
}

function inlines(items: readonly MarkdownInline[], links: boolean): ReactNode[] {
  return items.map((inline, index) => {
    switch (inline.type) {
      case 'TEXT':
        return inline.value
      case 'CODE':
        return (
          <code key={index} className={styles.code}>
            {inline.value}
          </code>
        )
      case 'BOLD':
        return <strong key={index}>{inlines(inline.children, links)}</strong>
      case 'ITALIC':
        return <em key={index}>{inlines(inline.children, links)}</em>
      case 'STRIKETHROUGH':
        return <del key={index}>{inlines(inline.children, links)}</del>
      case 'LINK':
        return links ? (
          <a key={index} className={styles.link} href={inline.url} target="_blank" rel="noreferrer">
            {inlines(inline.children, links)}
          </a>
        ) : (
          <span key={index} className={styles.link}>
            {inlines(inline.children, links)}
          </span>
        )
    }
  })
}
