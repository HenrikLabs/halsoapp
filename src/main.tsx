import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './stil/stil.css'

const rot = document.getElementById('rot')
if (!rot) throw new Error('Elementet #rot saknas i index.html')

createRoot(rot).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
