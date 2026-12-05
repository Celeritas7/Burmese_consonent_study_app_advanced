import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './App.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {window.supabase?<App />:<main><h1>Burmese study</h1><p>Sign-in is unavailable. Reload when online. Retained writing has not been deleted.</p></main>}
  </React.StrictMode>
)
