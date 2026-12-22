import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import store from './redux/api/Store.js'

const savedTheme = localStorage.getItem('website-theme')
const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
document.documentElement.dataset.theme =
  savedTheme === 'dark' || savedTheme === 'light'
    ? savedTheme
    : systemPrefersDark ? 'dark' : 'light'

const [brandPrimary, brandSecondary, brandSky, brandCream] =
  import.meta.env.MY_COLOR_PLATE
const root = document.documentElement
root.style.setProperty('--color-brand-primary', brandPrimary)
root.style.setProperty('--color-brand-secondary', brandSecondary)
root.style.setProperty('--color-brand-sky', brandSky)
root.style.setProperty('--color-brand-cream', brandCream)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
