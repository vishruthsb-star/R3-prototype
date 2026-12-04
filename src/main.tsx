import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Gallery from './ui/Gallery.tsx'
import IphoneShowcase from './showcase/IphoneShowcase.tsx'

const params = new URLSearchParams(window.location.search)
const showGallery = import.meta.env.DEV && params.get('gallery') === '1'
const isEmbedded = window.self !== window.top

/**
 * Presentation:
 * - phones (under 500px) and the iframe inside the showcase: the bare app;
 * - desktop at the root URL: the app inside the iPhone frame (the usability-test setup);
 * - ?showcase=0 forces the bare app at any width, which is the responsive desktop layout (DD-22);
 * - ?showcase=1 forces the frame.
 */
const showcaseParam = params.get('showcase')
const showShowcase = !isEmbedded && (showcaseParam === '1' || (showcaseParam !== '0' && window.innerWidth >= 500))

document.documentElement.classList.toggle('is-embedded', isEmbedded)

// A scenario link (?scenario=submitted) must reach the app inside the frame, then leave the address bar so a reload keeps progress.
const forward = new URLSearchParams(params)
forward.delete('showcase')
const frameSrc = `${import.meta.env.BASE_URL}${forward.size ? `?${forward}` : ''}`
if (showShowcase && params.has('scenario')) {
  const url = new URL(window.location.href)
  url.searchParams.delete('scenario')
  window.history.replaceState({}, '', url)
}

const view = showShowcase
  ? <IphoneShowcase src={frameSrc} title="Site Safety" appWidth={393} appHeight={852} />
  : <App />

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showGallery ? <Gallery /> : view}
  </StrictMode>,
)
