import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import { RequireAuth } from './auth/RequireAuth'
import { SessionProvider } from './auth/session'
import { SignInPage, SignUpPage } from './routes/AuthPages'
import { Dashboard } from './routes/Dashboard'
import { EditorPage } from './routes/EditorPage'
import { Landing } from './routes/Landing'
import { Privacy, Terms } from './routes/Legal'
import { About, Features, Help, NotFound, Pricing } from './routes/Pages'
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
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/draw" element={<RequireAuth><EditorPage /></RequireAuth>} />
          <Route path="/draw/:id" element={<RequireAuth><EditorPage /></RequireAuth>} />
          <Route path="/features" element={<Features />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/help" element={<Help />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
