import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Gallery from './ui/Gallery.tsx'
import IphoneShowcase from './showcase/IphoneShowcase.tsx'

const showGallery = import.meta.env.DEV && new URLSearchParams(window.location.search).get('gallery') === '1'
const isEmbedded = window.self !== window.top

document.documentElement.classList.toggle('is-embedded', isEmbedded)

const view = isEmbedded || window.innerWidth < 500
  ? <App />
  : <IphoneShowcase src={import.meta.env.BASE_URL} title="Site Safety" appWidth={393} appHeight={852} />

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showGallery ? <Gallery /> : view}
  </StrictMode>,
)
