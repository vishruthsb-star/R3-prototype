import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Gallery from './ui/Gallery.tsx'
import IphoneShowcase from './showcase/IphoneShowcase.tsx'

const params = new URLSearchParams(window.location.search)
const showGallery = import.meta.env.DEV && params.get('gallery') === '1'
// The app is a responsive web app at every width (DD-22). The iPhone frame is only a presentation mode: ?showcase=1.
const showShowcase = params.get('showcase') === '1' && window.self === window.top
const isEmbedded = window.self !== window.top

document.documentElement.classList.toggle('is-embedded', isEmbedded)

const view = showShowcase
  ? <IphoneShowcase src={import.meta.env.BASE_URL} title="Site Safety" appWidth={393} appHeight={852} />
  : <App />

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showGallery ? <Gallery /> : view}
  </StrictMode>,
)
