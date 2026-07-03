import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import Dashboard from './components/Dashboard'
import VoiceFraudPage from './components/VoiceFraudPage'
import TextFraudPage from './components/TextFraudPage'
import LinkFraudPage from './components/LinkFraudPage'

function AppLayout({ children }) {
  return (
    <div className="app">
      <header className="app-header">
        <span className="logo-icon">🛡️</span>
        <span className="logo-text">TrustLens</span>
      </header>
      {children}
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/voice" element={<VoiceFraudPage />} />
          <Route path="/text" element={<TextFraudPage />} />
          <Route path="/link" element={<LinkFraudPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  )
}

export default App
