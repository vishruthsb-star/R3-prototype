import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Gallery from './ui/Gallery.tsx'

const showGallery = import.meta.env.DEV && new URLSearchParams(window.location.search).get('gallery') === '1'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showGallery ? <Gallery /> : <App />}
  </StrictMode>,
)
