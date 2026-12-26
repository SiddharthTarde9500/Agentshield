import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { SecurityDataProvider } from './hooks/SecurityDataContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <SecurityDataProvider>
        <App />
      </SecurityDataProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
