import { useLayoutEffect, type RefObject } from 'react'

// Empty lines always left under the text
const FREE_LINES = 2

// A textarea as tall as its text plus two empty lines, never under minRows.
// Measured again when the text changes and when the field gets wider or
// narrower (the window is resized, so the lines wrap differently).
export function useAutoGrow(
  ref: RefObject<HTMLTextAreaElement | null>,
  value: string,
  minRows: number,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const element = ref.current
    if (!enabled || element === null) return
    // The lines typed are the floor, the measure adds those that wrap
    const typedLines = value.split('\n').length
    const fit = () => fitHeight(element, minRows, typedLines)
    fit()
    if (typeof ResizeObserver === 'undefined') return
    let width = element.clientWidth
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return
      width = element.clientWidth
      fit()
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, value, minRows, enabled])
}

function fitHeight(element: HTMLTextAreaElement, minRows: number, typedLines: number) {
  const style = getComputedStyle(element)
  const fontSize = parseFloat(style.fontSize) || 16
  const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.5
  const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
  const borders =
    (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0)
  // Shrinking the field for a moment would scroll the window back up: the
  // scroll of every parent is put back after the measure
  const scrolled = scrolledParents(element)
  element.style.height = '0px'
  const measured = Math.round((element.scrollHeight - padding) / lineHeight)
  const textLines = Math.max(1, typedLines, measured)
  const lines = Math.max(minRows, textLines + FREE_LINES)
  element.style.height = `${lines * lineHeight + padding + borders}px`
  for (const [parent, top] of scrolled) parent.scrollTop = top
}

function scrolledParents(element: HTMLElement): (readonly [HTMLElement, number])[] {
  const parents: (readonly [HTMLElement, number])[] = []
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    if (parent.scrollTop > 0) parents.push([parent, parent.scrollTop])
  }
  return parents
}
