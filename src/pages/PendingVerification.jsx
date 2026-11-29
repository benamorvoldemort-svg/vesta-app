import { Navigate } from 'react-router-dom'
import { Clock, XCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { logoutUser } from '../firebase/authService'
import { Button, Card, Logo } from '../components/ui'

export default function PendingVerification() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (!profile) return <Navigate to="/login" replace />
  const isRejected = profile?.status === 'rejected'

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'32px var(--gutter)' }}>
      <div style={{ maxWidth:480, width:'100%' }}>
        <div style={{ marginBottom:28 }}><Logo size={22}/></div>
        <Card style={{ padding:'36px 30px' }}>
          <span style={{ width:52, height:52, borderRadius:'50%', border:`1px solid ${isRejected ? 'rgba(168,78,61,0.35)' : 'var(--brown-line)'}`, color: isRejected ? 'var(--red)' : 'var(--brown)', display:'inline-flex', alignItems:'center', justifyContent:'center' }}>
            {isRejected ? <XCircle size={22} strokeWidth={1.5}/> : <Clock size={22} strokeWidth={1.5}/>}
          </span>

          {isRejected ? (
            <>
              <h1 style={{ fontSize:34, margin:'20px 0 12px' }}>Dossier <em style={{ color:'var(--brown)' }}>non retenu</em></h1>
              <p style={{ color:'var(--text-muted)', lineHeight:1.65, marginBottom:20 }}>
                Nous avons examiné votre dossier et ne pouvons pas vous intégrer à l’équipe Vesta pour le moment.
              </p>
              {profile?.rejectionReason && (
                <div style={{ background:'var(--red-light)', borderRadius:'var(--radius-sm)', padding:'14px 16px', marginBottom:20 }}>
                  <p style={{ fontSize:13, color:'var(--red)', fontWeight:600, marginBottom:4 }}>Raison</p>
                  <p style={{ fontSize:14 }}>{profile.rejectionReason}</p>
                </div>
              )}
              <p style={{ fontSize:14, color:'var(--text-muted)', marginBottom:28 }}>
                Une question ? Écrivez-nous à <a className="v-link" href="mailto:support@vestahome.ca" style={{ color:'var(--brown-dark)' }}>support@vestahome.ca</a>.
              </p>
            </>
          ) : (
            <>
              <h1 style={{ fontSize:34, margin:'20px 0 12px' }}>Dossier en <em style={{ color:'var(--brown)' }}>vérification</em></h1>
              <p style={{ color:'var(--text-muted)', lineHeight:1.65, marginBottom:24 }}>
                Nous vous écrivons sous 24 à 48 heures à <b style={{ color:'var(--text)', fontWeight:500 }}>{profile?.email}</b>.
              </p>
              <ol style={{ listStyle:'none', borderTop:'1px solid var(--border)', marginBottom:28 }}>
                {['Vérification de votre identité', 'Examen de votre expérience', 'Activation de votre compte'].map((s, i) => (
                  <li key={s} style={{ display:'flex', gap:14, padding:'13px 0', borderBottom:'1px solid var(--border)', fontSize:15 }}>
                    <span className="num" style={{ minWidth:16 }}>{i + 1}</span>{s}
                  </li>
                ))}
              </ol>
            </>
          )}
          <Button variant="outline" onClick={logoutUser}>Se déconnecter</Button>
        </Card>
      </div>
    </div>
  )
}
