import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { loadContent } from './lib/content'
import './styles.css'

loadContent().then(() =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  ),
)
