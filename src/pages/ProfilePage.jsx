import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase/config'
import { uploadPhoto } from '../firebase/photoService'
import { Card, Button, Input, SectionLabel, Divider, Toast } from '../components/ui'
import { useToast } from '../hooks/useToast'
import { ArrowLeft, Camera, KeyRound, UserRound } from 'lucide-react'

export default function ProfilePage() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [nom, setNom]             = useState(profile?.displayName || profile?.nom || '')
  const [bio, setBio]             = useState(profile?.bio || '')
  const [disponible, setDisponible] = useState(profile?.disponible || false)
  const [photoURL, setPhotoURL]   = useState(profile?.photoURL || '')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving]       = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const { toast, notify } = useToast()
  const fileRef = useRef()

  const isPrestataire = profile?.role === 'prestataire' || profile?.role === 'worker'

  async function handlePhotoChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadPhoto(file)
      setPhotoURL(url)
    } catch {
      notify('Erreur lors du téléchargement de la photo.')
    } finally {
      setUploading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const updates = { displayName: nom, nom }
      if (isPrestataire) {
        updates.bio = bio
        updates.disponible = disponible
        updates.photoURL = photoURL
      }
      await updateDoc(doc(db, 'users', profile.uid), updates)
      notify('Profil enregistré.')
    } catch {
      notify('Erreur lors de la sauvegarde.')
    } finally {
      setSaving(false)
    }
  }

  async function handlePasswordReset() {
    try {
      await sendPasswordResetEmail(auth, profile.email)
      setResetSent(true)
      notify('Lien de réinitialisation envoyé.')
    } catch {
      notify('Erreur lors de l\'envoi.')
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <main className="app-wrap" style={{ maxWidth: 560 }}>

        <button onClick={() => navigate(-1)} className="v-btn v-btn--sm" style={{ background:'none', color:'var(--text-muted)', paddingLeft:0, marginBottom:20 }}>
          <ArrowLeft size={15} strokeWidth={1.75}/> Retour
        </button>

        <div className="page-head">
          <div>
            <p className="eyebrow">{isPrestataire ? 'Prestataire' : 'Client'}</p>
            <h1 className="page-title">Mon <em>profil</em></h1>
          </div>
        </div>

        {isPrestataire && (
          <Card style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 20 }}>
            <button onClick={() => fileRef.current.click()} aria-label="Changer la photo de profil" className="pf-avatar">
              {photoURL ? <img src={photoURL} alt=""/> : <UserRound size={30} strokeWidth={1.25}/>}
              <span className="pf-avatar__over"><Camera size={18} strokeWidth={1.75}/></span>
            </button>
            <div>
              <p style={{ fontFamily:'var(--font-display)', fontSize: 22 }}>{nom || 'Votre nom'}</p>
              <button onClick={() => fileRef.current.click()} disabled={uploading} className="v-link" style={{ background:'none', border:'none', color:'var(--brown-dark)', fontSize:13, fontWeight:500, cursor:'pointer', padding:'6px 0' }}>
                {uploading ? 'Envoi de la photo…' : 'Changer la photo'}
              </button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />
          </Card>
        )}

        {/* Infos générales */}
        <Card style={{ marginBottom: 16 }}>
          <SectionLabel>Informations</SectionLabel>
          <Input
            label="Nom complet"
            value={nom}
            onChange={e => setNom(e.target.value)}
            placeholder="Marie Dupont"
          />
          <Input label="Courriel" value={profile?.email || ''} readOnly disabled hint="Le courriel sert à vous connecter et ne peut pas être modifié ici."/>

          {isPrestataire && (
            <>
              <Divider />
              <label htmlFor="pf-bio" style={{ display:'block', fontSize:13, fontWeight:500, marginBottom:6 }}>Présentation</label>
              <textarea id="pf-bio" className="v-field" value={bio} onChange={e => setBio(e.target.value)} placeholder="Votre expérience et vos spécialités" rows={3} style={{ resize:'none', marginBottom:16 }}/>

              <Divider />
              <SectionLabel>Disponibilité</SectionLabel>
              <button role="switch" aria-checked={disponible} onClick={() => setDisponible(d => !d)} className="v-choice pf-switch">
                <span>
                  <span style={{ display:'block', fontWeight:600, fontSize:14 }}>{disponible ? 'Disponible' : 'Indisponible'}</span>
                  <span style={{ display:'block', fontSize:13, color:'var(--text-muted)', marginTop:2 }}>{disponible ? 'Vous recevez les nouvelles missions.' : 'Les nouvelles missions ne vous sont pas proposées.'}</span>
                </span>
                <span className="pf-switch__track" data-on={disponible}><span/></span>
              </button>
            </>
          )}
        </Card>

        {/* Sécurité */}
        <Card style={{ marginBottom: 24 }}>
          <SectionLabel>Sécurité</SectionLabel>
          {resetSent ? (
            <p style={{ fontSize: 14, color: 'var(--green)' }}>Le lien de réinitialisation est envoyé à {profile?.email}.</p>
          ) : (
            <Button variant="outline" icon={KeyRound} onClick={handlePasswordReset}>Changer mon mot de passe</Button>
          )}
        </Card>

        <Button onClick={handleSave} loading={saving} size="lg">
          Enregistrer les modifications
        </Button>

      </main>
      <Toast message={toast.msg} show={toast.show} />
    </div>
  )
}
