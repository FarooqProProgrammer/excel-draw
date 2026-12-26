import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import './index.css'
import { SessionProvider } from './auth/session'
import { SignInPage, SignUpPage } from './routes/AuthPages'
import { Dashboard } from './routes/Dashboard'
import { EditorPage } from './routes/EditorPage'
import { Landing } from './routes/Landing'
import { initTheme } from './theme'
import { McpBridge } from './mcp/McpBridge'

initTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <McpBridge />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/sign-in/*" element={<SignInPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/draw" element={<EditorPage />} />
          <Route path="/draw/:id" element={<EditorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
