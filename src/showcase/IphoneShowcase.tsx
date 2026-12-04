import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import IphoneFrame from './IphoneFrame'
import { IPHONE_FRAME_ASPECT } from './mockupGeometry'
import './IphoneShowcase.css'

/** Physical device box (bezel only) in CSS px at scale 1: drawn 360 wide, height from the bezel aspect ratio. */
const DEVICE = { width: 360, height: 360 / IPHONE_FRAME_ASPECT } as const

interface IphoneShowcaseProps {
  /** URL loaded inside the phone screen. Same-origin recommended. */
  src: string
  title?: string
  /** Logical viewport the embedded app renders at (CSS px). */
  appWidth?: number
  appHeight?: number
  /** Forwarded to the iframe `allow` attribute, e.g. "microphone; autoplay". */
  allow?: string
  /** Upper bound for auto-fit scaling. */
  maxScale?: number
  /** Fraction of the available window the phone may fill (0 to 1). */
  fillRatio?: number
}

function viewportSize() {
  return {
    width: window.innerWidth,
    height: window.visualViewport?.height ?? window.innerHeight,
  }
}

export default function IphoneShowcase({
  src,
  title = 'Embedded app',
  appWidth = 402,
  appHeight = 844,
  allow,
  maxScale = 1.5,
  fillRatio = 0.9,
}: IphoneShowcaseProps) {
  const [viewport, setViewport] = useState(viewportSize)

  useEffect(() => {
    const update = () => setViewport(viewportSize())
    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', update)
    window.visualViewport?.addEventListener('resize', update)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
      window.visualViewport?.removeEventListener('resize', update)
    }
  }, [])

  const padding = viewport.width <= 600 ? 12 : 24
  const scale = useMemo(() => {
    const fit = Math.min(
      (viewport.width - padding * 2) / DEVICE.width,
      (viewport.height - padding * 2) / DEVICE.height,
    )
    return Math.max(0.3, Math.min(maxScale, fit * fillRatio))
  }, [viewport, padding, maxScale, fillRatio])

  const style = {
    '--showcase-horizontal-space': `${padding * 2}px`,
    '--showcase-vertical-space': `${padding * 2}px`,
    '--showcase-device-width': `${DEVICE.width * scale}px`,
    '--showcase-device-height': `${DEVICE.height * scale}px`,
  } as CSSProperties

  return (
    <main className="iphone-showcase" style={style}>
      <h1 className="iphone-showcase__title">{title}</h1>
      <div className="iphone-showcase__device-slot">
        <IphoneFrame scale={scale} src={src} title={title} appWidth={appWidth} appHeight={appHeight} allow={allow} />
      </div>
    </main>
  )
}
