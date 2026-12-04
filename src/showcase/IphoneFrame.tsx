import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  IPHONE_FRAME_ASPECT,
  IPHONE_FRAME_BOUNDS,
  IPHONE_SCREEN_VIEWPORT,
} from './mockupGeometry'

/** One CSS px of overscan prevents fractional-transform seams at scaled sizes. */
const DISPLAY_OVERSCAN = 1

/* All values are fractions of the frame box (the hardware's outer bounds). */
const aperture = {
  left: (IPHONE_SCREEN_VIEWPORT.x - IPHONE_FRAME_BOUNDS.x) / IPHONE_FRAME_BOUNDS.width,
  top: (IPHONE_SCREEN_VIEWPORT.y - IPHONE_FRAME_BOUNDS.y) / IPHONE_FRAME_BOUNDS.height,
  width: IPHONE_SCREEN_VIEWPORT.width / IPHONE_FRAME_BOUNDS.width,
  height: IPHONE_SCREEN_VIEWPORT.height / IPHONE_FRAME_BOUNDS.height,
  radiusX: IPHONE_SCREEN_VIEWPORT.cornerRadiusX / IPHONE_SCREEN_VIEWPORT.width,
  radiusY: IPHONE_SCREEN_VIEWPORT.cornerRadiusY / IPHONE_SCREEN_VIEWPORT.height,
} as const

/** The whole PNG canvas, positioned relative to the frame box. */
const image = {
  left: -IPHONE_FRAME_BOUNDS.x / IPHONE_FRAME_BOUNDS.width,
  top: -IPHONE_FRAME_BOUNDS.y / IPHONE_FRAME_BOUNDS.height,
  width: 1 / IPHONE_FRAME_BOUNDS.width,
  height: 1 / IPHONE_FRAME_BOUNDS.height,
} as const

interface IphoneFrameProps {
  scale: number
  src: string
  title: string
  appWidth: number
  appHeight: number
  allow?: string
}

export default function IphoneFrame({ scale, src, title, appWidth, appHeight, allow }: IphoneFrameProps) {
  const apertureRef = useRef<HTMLDivElement>(null)
  const [productScale, setProductScale] = useState(1)

  useLayoutEffect(() => {
    const element = apertureRef.current
    if (!element) return

    const updateScale = () => {
      const { clientWidth: width, clientHeight: height } = element
      // Cover (not contain) the aperture: the bezel crops any tiny excess.
      setProductScale(
        Math.max(
          (width + DISPLAY_OVERSCAN * 2) / appWidth,
          (height + DISPLAY_OVERSCAN * 2) / appHeight,
        ),
      )
    }

    updateScale()
    const observer = new ResizeObserver(updateScale)
    observer.observe(element)
    return () => observer.disconnect()
  }, [appWidth, appHeight])

  const style = {
    '--iphone-frame-aspect': IPHONE_FRAME_ASPECT,
    '--iphone-aperture-left': `${aperture.left * 100}%`,
    '--iphone-aperture-top': `${aperture.top * 100}%`,
    '--iphone-aperture-width': `${aperture.width * 100}%`,
    '--iphone-aperture-height': `${aperture.height * 100}%`,
    '--iphone-aperture-radius-x': `${aperture.radiusX * 100}%`,
    '--iphone-aperture-radius-y': `${aperture.radiusY * 100}%`,
    '--iphone-frame-image-left': `${image.left * 100}%`,
    '--iphone-frame-image-top': `${image.top * 100}%`,
    '--iphone-frame-image-width': `${image.width * 100}%`,
    '--iphone-frame-image-height': `${image.height * 100}%`,
    '--iphone-product-scale': productScale,
    '--iphone-device-scale': scale,
    '--iphone-app-width': `${appWidth}px`,
    '--iphone-app-height': `${appHeight}px`,
  } as CSSProperties

  return (
    <div className="iphone-frame" style={style}>
      <div ref={apertureRef} className="iphone-frame__aperture">
        <div className="iphone-frame__product-viewport">
          <iframe className="iphone-frame__product" src={src} title={title} allow={allow} />
        </div>
      </div>
      <img
        className="iphone-frame__hardware"
        src={`${import.meta.env.BASE_URL}mockups/iphone-frame.png`}
        alt=""
        aria-hidden="true"
      />
    </div>
  )
}
