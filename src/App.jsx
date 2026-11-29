import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import ClientPage from './pages/ClientPage'
import PrestatairePage from './pages/PrestatairePage'
import ProfilePage from './pages/ProfilePage'
import AdminDashboard from './pages/AdminDashboard'
import PrestataireOnboarding from './pages/PrestataireOnboarding'
import PendingVerification from './pages/PendingVerification'
import LandingPage from './pages/LandingPage'
import CGUPage from './pages/CGUPage'
import PrivacyPage from './pages/PrivacyPage'
import CookieBanner from './components/CookieBanner'
import { Logo } from './components/ui'

function HomeRedirect() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (profile?.role === 'client') return <Navigate to="/dashboard/client" replace />
  if (profile?.role === 'prestataire') return <Navigate to="/dashboard/prestataire" replace />
  if (profile?.role === 'admin') return <Navigate to="/admin" replace />
  return <Navigate to="/home" replace />
}

function Router() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showInstall, setShowInstall] = useState(false)

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstall(true)
    })
  }, [])

  async function handleInstall() {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
    setShowInstall(false)
  }

  return (
    <>
      <Routes>
        <Route path="/home" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/dashboard/client"
          element={
            <ProtectedRoute requiredRole="client">
              <ClientPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/prestataire"
          element={
            <ProtectedRoute requiredRole="prestataire">
              <PrestatairePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route path="/onboarding" element={<PrestataireOnboarding />} />
        <Route path="/pending-verification" element={<PendingVerification />} />

        <Route path="/cgu" element={<CGUPage />} />
        <Route path="/confidentialite" element={<PrivacyPage />} />

        <Route path="/" element={<HomeRedirect />} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>

      <CookieBanner />

      {showInstall && (
        <div role="dialog" aria-label="Installer Vesta" style={{
          position:'fixed', bottom:16, left:16, right:16, zIndex:9999, maxWidth:520, margin:'0 auto',
          background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'var(--radius)',
          padding:'16px 18px', boxShadow:'var(--shadow-md)',
          display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <Logo size={18}/>
            <p style={{ fontSize:13, color:'var(--text-muted)' }}>Ajoutez Vesta à votre écran d’accueil.</p>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="v-btn v-btn--outline v-btn--sm" onClick={() => setShowInstall(false)}>Plus tard</button>
            <button className="v-btn v-btn--primary v-btn--sm" onClick={handleInstall}>Installer l’app</button>
          </div>
        </div>
      )}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Router />
      </AuthProvider>
    </BrowserRouter>
  )
}
