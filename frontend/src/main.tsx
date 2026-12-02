import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { LeyendasGlobales } from './components/Leyenda'
import './styles.css'
import './diseno.css'

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
    <LeyendasGlobales />
  </React.StrictMode>,
)
