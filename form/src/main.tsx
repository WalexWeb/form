import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Routes, Route } from 'react-router-dom'
import { Provider } from 'jotai'
import './index.css'
import App from './App.tsx'
import AdminPage from './AdminPage.tsx'

const isFileProtocol = window.location.protocol === 'file:'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider>
      {isFileProtocol ? (
        <HashRouter>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </HashRouter>
      ) : (
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </BrowserRouter>
      )}
    </Provider>
  </StrictMode>,
)
