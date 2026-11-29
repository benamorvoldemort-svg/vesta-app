import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { loginUser, registerUser } from '../firebase/authService'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase/config'
import { Button, Input, Card, Logo } from '../components/ui'
import { House, BriefcaseBusiness, ArrowLeft } from 'lucide-react'

const AUTH_ERRORS = {
  'auth/invalid-credential': 'Courriel ou mot de passe incorrect.',
  'auth/wrong-password': 'Courriel ou mot de passe incorrect.',
  'auth/user-not-found': 'Aucun compte pour ce courriel.',
  'auth/email-already-in-use': 'Un compte existe déjà avec ce courriel. Connectez-vous.',
  'auth/weak-password': 'Le mot de passe doit contenir au moins 6 caractères.',
  'auth/invalid-email': 'Écrivez un courriel valide, par exemple nom@domaine.com.',
  'auth/missing-password': 'Écrivez votre mot de passe.',
  'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes.',
  'auth/network-request-failed': 'Connexion impossible. Vérifiez votre réseau.',
}
const authMessage = e => AUTH_ERRORS[e?.code] || 'Une erreur est survenue. Réessayez.'

export default function LoginPage() {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('client')
  const [form, setForm] = useState({ email: '', password: '', displayName: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showReset, setShowReset] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetStatus, setResetStatus] = useState(null) // 'success' | 'error'
  const [resetLoading, setResetLoading] = useState(false)
  const navigate = useNavigate()
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit() {
    setError(''); setLoading(true)
    try {
      if (mode === 'signup') {
        const u = await registerUser(form.email, form.password, role, form.displayName)
        navigate(u.role === 'client' ? '/dashboard/client' : '/onboarding')
      } else {
        const u = await loginUser(form.email, form.password)
        navigate(u.role === 'client' ? '/dashboard/client' : '/dashboard/prestataire')
      }
    } catch (e) { setError(authMessage(e)) }
    finally { setLoading(false) }
  }

  async function handleReset() {
    if (!resetEmail.trim()) return
    setResetLoading(true)
    setResetStatus(null)
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim())
      setResetStatus('success')
    } catch (e) {
      setResetStatus('error')
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'32px var(--gutter)' }}>
      <div style={{ width:'100%', maxWidth:420 }}>

        <Link to="/home" style={{ display:'inline-flex', alignItems:'center', gap:6, fontSize:13, color:'var(--text-muted)', textDecoration:'none', marginBottom:32, minHeight:44 }}>
          <ArrowLeft size={15} strokeWidth={1.75}/> Retour à l’accueil
        </Link>
        <div style={{ marginBottom:28 }}>
          <Logo size={24}/>
          <h1 style={{ fontSize:40, marginTop:28 }}>
            {mode === 'login' ? <>Bon retour <em style={{ color:'var(--brown)' }}>parmi nous</em></> : <>Créez votre <em style={{ color:'var(--brown)' }}>compte</em></>}
          </h1>
          <p style={{ color:'var(--text-muted)', fontSize:15, marginTop:10 }}>
            Ménage de logements et de restaurants à Montréal.
          </p>
        </div>

        <Card>
          <div style={{ display:'flex', background:'var(--bg-section)', borderRadius:'var(--radius-sm)', padding:3, marginBottom:20 }}>
            {['login', 'signup'].map(m => (
              <button key={m} onClick={() => { setMode(m); setShowReset(false); setResetStatus(null) }} style={{
                flex:1, padding:'9px', minHeight:38, borderRadius:7, border:'none',
                background: mode===m ? 'var(--bg-card)' : 'transparent',
                color: mode===m ? 'var(--text)' : 'var(--text-muted)',
                fontWeight:500, fontSize:14, cursor:'pointer', transition:'all 0.2s',
                boxShadow: mode===m ? 'var(--shadow)' : 'none',
              }}>
                {m === 'login' ? 'Connexion' : 'Inscription'}
              </button>
            ))}
          </div>

          {mode === 'signup' && (
            <>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:14 }}>
                {[
                  { k:'client', l:'Client', d:'Je réserve un ménage', icon: House },
                  { k:'prestataire', l:'Prestataire', d:'J’offre mes services', icon: BriefcaseBusiness }
                ].map(r => (
                  <button key={r.k} onClick={() => setRole(r.k)} className="v-choice" aria-pressed={role===r.k} style={{ padding:14 }}>
                    <r.icon size={18} strokeWidth={1.5} color="var(--brown)"/>
                    <div style={{ fontWeight:600, fontSize:14, color:'var(--text)', marginTop:10 }}>{r.l}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>{r.d}</div>
                  </button>
                ))}
              </div>
              <Input label="Nom complet" placeholder="Marie Dupont" value={form.displayName} onChange={e => set('displayName', e.target.value)} />
            </>
          )}

          <Input label="Courriel" type="email" placeholder="vous@exemple.com" autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} />

          {!showReset && (
            <>
              <Input label="Mot de passe" type="password" placeholder="••••••••" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={e => set('password', e.target.value)} />

              {mode === 'login' && (
                <div style={{ textAlign:'right', marginTop:-8, marginBottom:14 }}>
                  <button
                    onClick={() => { setShowReset(true); setResetEmail(form.email); setResetStatus(null) }}
                    style={{ background:'none', border:'none', color:'var(--brown-dark)', fontSize:13, cursor:'pointer', padding:'8px 0', minHeight:36 }}>
                    Mot de passe oublié ?
                  </button>
                </div>
              )}
            </>
          )}

          {showReset && (
            <div style={{ marginBottom:14, padding:'16px', borderRadius:'var(--radius-sm)', background:'var(--bg-section)', border:'1px solid var(--border)' }}>
              <p style={{ fontSize:13, fontWeight:600, color:'var(--text)', marginBottom:10 }}>Réinitialiser le mot de passe</p>
              <Input
                label="Adresse courriel"
                type="email"
                placeholder="vous@exemple.com"
                value={resetEmail}
                onChange={e => { setResetEmail(e.target.value); setResetStatus(null) }}
              />

              {resetStatus === 'success' && (
                <div style={{ padding:'10px 14px', borderRadius:8, background:'var(--green-light)', border:'1px solid rgba(107,158,120,0.3)', marginBottom:12 }}>
                  <p style={{ fontSize:13, color:'var(--green)' }}>Le lien de réinitialisation est envoyé à votre courriel.</p>
                </div>
              )}
              {resetStatus === 'error' && (
                <div style={{ padding:'10px 14px', borderRadius:8, background:'var(--red-light)', border:'1px solid rgba(192,97,79,0.2)', marginBottom:12 }}>
                  <p style={{ fontSize:13, color:'var(--red)' }}>Aucun compte trouvé pour ce courriel.</p>
                </div>
              )}

              <div style={{ display:'flex', gap:8 }}>
                <button
                  onClick={() => { setShowReset(false); setResetStatus(null) }}
                  style={{ flex:1, padding:'10px', borderRadius:'var(--radius-sm)', border:'1px solid var(--border)', background:'transparent', color:'var(--text-muted)', fontSize:13, fontWeight:600, cursor:'pointer' }}>
                  Annuler
                </button>
                <div style={{ flex:2 }}>
                  <Button onClick={handleReset} loading={resetLoading} disabled={resetStatus === 'success'}>
                    Envoyer le lien
                  </Button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div style={{ padding:'10px 14px', borderRadius:8, background:'var(--red-light)', border:'1px solid rgba(192,97,79,0.2)', marginBottom:14 }}>
              <p role="alert" style={{ fontSize:13, color:'var(--red)' }}>{error}</p>
            </div>
          )}

          {mode === 'signup' && !showReset && (
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', marginBottom: 14 }}>
              <input type="checkbox" checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)}
                style={{ width: 16, height: 16, marginTop: 2, accentColor: 'var(--brown)', flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                J'accepte les{' '}
                <Link to="/cgu" target="_blank" style={{ color: 'var(--brown)', fontWeight: 600, textDecoration: 'none' }}>conditions d'utilisation</Link>
                {' '}et la{' '}
                <Link to="/confidentialite" target="_blank" style={{ color: 'var(--brown)', fontWeight: 600, textDecoration: 'none' }}>politique de confidentialité</Link>
              </span>
            </label>
          )}

          {!showReset && (
            <Button onClick={handleSubmit} loading={loading} disabled={mode === 'signup' && !acceptedTerms}>
              {mode === 'login' ? 'Se connecter' : "Créer mon compte"}
            </Button>
          )}
        </Card>
      </div>
    </div>
  )
}
