import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { loadContent } from './lib/content'
import { Showcase } from './ui/Showcase'
import './styles.css'

const work = new URLSearchParams(window.location.search).get('work')

loadContent().then(() =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      {work ? <Showcase k={work} /> : <App />}
    </React.StrictMode>,
  ),
)
