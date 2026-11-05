import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { loadContent } from './lib/content'
import { Pulse } from './ui/Pulse'
import { Showcase } from './ui/Showcase'
import './styles.css'

const params = new URLSearchParams(window.location.search)
const work = params.get('work')
const page = params.get('page')

loadContent().then(() =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      {work ? <Showcase k={work} /> : page === 'pulse' ? <Pulse /> : <App />}
    </React.StrictMode>,
  ),
)
