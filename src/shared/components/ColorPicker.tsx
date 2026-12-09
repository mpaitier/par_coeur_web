import { useState, type CSSProperties } from 'react'
import {
  fromHsv,
  parseHexColor,
  toHexColor,
  toHsv,
  type ArgbColor,
  type Hsv,
} from '../../core/utils/color'
import { Button } from './Button'
import styles from './ColorPicker.module.css'
import { Dialog } from './Dialog'
import { PRESET_COLORS } from './presetColors'

interface ColorSwatchProps {
  readonly color: ArgbColor
  readonly label: string
  readonly selected?: boolean
  readonly size?: number
  readonly onClick?: () => void
}

export function ColorSwatch({
  color,
  label,
  selected = false,
  size = 36,
  onClick,
}: ColorSwatchProps) {
  const style: CSSProperties = { background: toHexColor(color), width: size, height: size }
  if (!onClick)
    return <span className={styles.swatch} style={style} role="img" aria-label={label} />
  return (
    <button
      type="button"
      className={styles.swatch}
      style={style}
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
    />
  )
}

interface ColorPickerDialogProps {
  readonly initialColor: ArgbColor
  readonly recentColors: readonly ArgbColor[]
  readonly onConfirm: (color: ArgbColor) => void
  readonly onDismiss: () => void
}

const HUE_STOPS = 12

// 12 preset colors, the recent colors, and a custom color set with sliders or
// a hex code, like ColorPickerDialog on Android
export function ColorPickerDialog({
  initialColor,
  recentColors,
  onConfirm,
  onDismiss,
}: ColorPickerDialogProps) {
  const [selected, setSelected] = useState(initialColor)
  const [hsv, setHsv] = useState<Hsv>(() => toHsv(initialColor))
  const [hexText, setHexText] = useState(() => toHexColor(initialColor))

  // A swatch or a hex code: the exact color is kept, sliders follow
  const selectColor = (color: ArgbColor, updateHex = true) => {
    setSelected(color)
    setHsv(toHsv(color))
    if (updateHex) setHexText(toHexColor(color))
  }

  // A slider moved: the color is computed from the three values
  const changeHsv = (change: Partial<Hsv>) => {
    const next = { ...hsv, ...change }
    const color = fromHsv(next)
    setHsv(next)
    setSelected(color)
    setHexText(toHexColor(color))
  }

  const gradient = (colors: Hsv[]) =>
    `linear-gradient(to right, ${colors.map((it) => toHexColor(fromHsv(it))).join(', ')})`

  return (
    <Dialog
      title="Choisir une couleur"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button variant="text" onClick={() => onConfirm(selected)}>
            OK
          </Button>
        </>
      }
    >
      <SwatchGrid
        label="Couleurs"
        colors={PRESET_COLORS}
        selected={selected}
        onSelect={selectColor}
      />
      {recentColors.length > 0 && (
        <SwatchGrid
          label="Récentes"
          colors={recentColors}
          selected={selected}
          onSelect={selectColor}
        />
      )}
      <section className={styles.section}>
        <h3 className={styles.sectionLabel}>Personnalisée</h3>
        <div className={styles.custom}>
          <ColorSwatch
            color={selected}
            label={`Couleur choisie ${toHexColor(selected)}`}
            size={48}
          />
          <label className={styles.hex}>
            <span>Code (#RRGGBB)</span>
            <input
              value={hexText}
              aria-invalid={parseHexColor(hexText) === null}
              spellCheck={false}
              onChange={(event) => {
                const text = event.target.value
                setHexText(text)
                const color = parseHexColor(text)
                if (color !== null) selectColor(color, false)
              }}
            />
          </label>
        </div>
        {/* Each bar shows the colors it can give, the two other values staying as they are */}
        <GradientSlider
          label="Teinte"
          value={hsv.hue}
          max={360}
          background={gradient(
            Array.from({ length: HUE_STOPS + 1 }, (_, i) => ({
              ...hsv,
              hue: (360 * i) / HUE_STOPS,
            })),
          )}
          onChange={(hue) => changeHsv({ hue })}
        />
        <GradientSlider
          label="Saturation"
          value={hsv.saturation}
          max={1}
          background={gradient([
            { ...hsv, saturation: 0 },
            { ...hsv, saturation: 1 },
          ])}
          onChange={(saturation) => changeHsv({ saturation })}
        />
        <GradientSlider
          label="Luminosité"
          value={hsv.brightness}
          max={1}
          background={gradient([
            { ...hsv, brightness: 0 },
            { ...hsv, brightness: 1 },
          ])}
          onChange={(brightness) => changeHsv({ brightness })}
        />
      </section>
    </Dialog>
  )
}

interface SwatchGridProps {
  readonly label: string
  readonly colors: readonly ArgbColor[]
  readonly selected: ArgbColor
  readonly onSelect: (color: ArgbColor) => void
}

function SwatchGrid({ label, colors, selected, onSelect }: SwatchGridProps) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionLabel}>{label}</h3>
      <div className={styles.grid}>
        {colors.map((color) => (
          <ColorSwatch
            key={color}
            color={color}
            label={toHexColor(color)}
            selected={color === selected}
            onClick={() => onSelect(color)}
          />
        ))}
      </div>
    </section>
  )
}

interface GradientSliderProps {
  readonly label: string
  readonly value: number
  readonly max: number
  readonly background: string
  readonly onChange: (value: number) => void
}

function GradientSlider({ label, value, max, background, onChange }: GradientSliderProps) {
  return (
    <label className={styles.slider}>
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={max}
        step={max / 360}
        value={value}
        style={{ background }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}
