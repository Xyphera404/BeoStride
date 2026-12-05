import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { RaceProvider } from './context/RaceContext.jsx'
import './styles/base.css'
import './styles/app.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <RaceProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </RaceProvider>
    </BrowserRouter>
  </StrictMode>
)
