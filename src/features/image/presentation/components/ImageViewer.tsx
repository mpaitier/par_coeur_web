import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from '../../../../shared/components/IconButton'
import type { ElementImage } from '../../domain/entities/ElementImage'
import styles from './Images.module.css'

const MAX_ZOOM = 5
const DOUBLE_CLICK_ZOOM = 2.5
const WHEEL_STEP = 0.0015
const BUTTON_ZOOM_STEP = 1.5

interface Zoom {
  readonly scale: number
  readonly x: number
  readonly y: number
}

const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 }

const clampScale = (scale: number) => Math.min(MAX_ZOOM, Math.max(1, scale))

interface ImageViewerProps {
  readonly images: readonly ElementImage[]
  readonly initialIndex: number
  readonly onDismiss: () => void
}

// The images in full screen over the page, blurred behind, one at a time,
// with buttons and the arrow keys to go to the previous or the next one. The
// frame of the image can be resized from its corner. The wheel, a pinch or
// the zoom buttons zoom, a drag moves a zoomed image, a double click zooms in
// or out. Escape or a click beside the image closes it. Like
// ImageViewerDialog.kt.
export function ImageViewer({ images, initialIndex, onDismiss }: ImageViewerProps) {
  const [index, setIndex] = useState(initialIndex)
  const [zoom, setZoom] = useState<Zoom>(NO_ZOOM)
  const panel = useRef<HTMLDivElement>(null)
  // Fingers or mouse on the image, for the drags and the pinches
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const shown = Math.min(index, images.length - 1)
  const image = images[shown]

  useEffect(() => {
    const previous = document.activeElement
    panel.current?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  // Escape closes the viewer wherever the focus is (a disabled arrow loses it)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onDismiss])

  const go = (next: number) => {
    setIndex(Math.min(images.length - 1, Math.max(0, next)))
    setZoom(NO_ZOOM)
  }

  const onPointerDown = (event: PointerEvent<HTMLImageElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const element = event.currentTarget
    if (typeof element.setPointerCapture === 'function') element.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent<HTMLImageElement>) => {
    const before = pointers.current.get(event.pointerId)
    if (!before) return
    const others = [...pointers.current.entries()].filter(([id]) => id !== event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const other = others[0]?.[1]
    if (other) {
      // Pinch: the scale follows the distance between the two fingers
      const was = Math.hypot(before.x - other.x, before.y - other.y)
      const now = Math.hypot(event.clientX - other.x, event.clientY - other.y)
      if (was > 0) setZoom((z) => ({ ...z, scale: clampScale((z.scale * now) / was) }))
    } else {
      setZoom((z) =>
        z.scale === 1
          ? z
          : { ...z, x: z.x + event.clientX - before.x, y: z.y + event.clientY - before.y },
      )
    }
  }
  const onPointerEnd = (event: PointerEvent<HTMLImageElement>) => {
    pointers.current.delete(event.pointerId)
    setZoom((z) => (z.scale === 1 ? NO_ZOOM : z))
  }
  const zoomTo = (target: number) => {
    const scale = clampScale(target)
    setZoom(scale === 1 ? NO_ZOOM : { ...zoom, scale })
  }
  const onWheel = (event: WheelEvent<HTMLImageElement>) =>
    zoomTo(zoom.scale * (1 - event.deltaY * WHEEL_STEP))

  if (!image) return null
  return createPortal(
    <div
      ref={panel}
      className={styles.viewer}
      role="dialog"
      aria-modal="true"
      aria-label={`Image ${shown + 1} sur ${images.length}`}
      tabIndex={-1}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss()
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') {
          go(shown - 1)
        } else if (event.key === 'ArrowRight') {
          go(shown + 1)
        }
      }}
    >
      <div className={styles.viewerFrame}>
        <img
          key={shown}
          className={styles.viewerImage}
          src={image.url}
          alt={`Image ${shown + 1}`}
          referrerPolicy="no-referrer"
          draggable={false}
          style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})` }}
          onDoubleClick={() =>
            setZoom(zoom.scale > 1 ? NO_ZOOM : { ...NO_ZOOM, scale: DOUBLE_CLICK_ZOOM })
          }
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        />
      </div>
      <IconButton icon="close" label="Fermer" className={styles.viewerClose} onClick={onDismiss} />
      <div className={styles.viewerNav}>
        <IconButton
          icon="zoomOut"
          label="Dézoomer"
          disabled={zoom.scale === 1}
          onClick={() => zoomTo(zoom.scale / BUTTON_ZOOM_STEP)}
        />
        {images.length > 1 && (
          <>
            <IconButton
              icon="chevronLeft"
              label="Image précédente"
              disabled={shown === 0}
              onClick={() => go(shown - 1)}
            />
            <span>
              {shown + 1} / {images.length}
            </span>
            <IconButton
              icon="chevron"
              label="Image suivante"
              disabled={shown === images.length - 1}
              onClick={() => go(shown + 1)}
            />
          </>
        )}
        <IconButton
          icon="zoomIn"
          label="Zoomer"
          disabled={zoom.scale === MAX_ZOOM}
          onClick={() => zoomTo(zoom.scale * BUTTON_ZOOM_STEP)}
        />
      </div>
    </div>,
    document.body,
  )
}
