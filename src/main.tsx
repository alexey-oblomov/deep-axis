import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Не найден корневой узел приложения')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
