import { useState, useRef } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { uploadPhoto } from '../firebase/photoService'
import { Card, Button, Input, SectionLabel, Divider, Logo } from '../components/ui'
import { ArrowLeft, ArrowRight, Check, Paperclip, UserRound } from 'lucide-react'
import './client.css'

const TYPES_NETTOYAGE = [
  'Résidentiel', 'Restaurant', 'Commercial', 'Post-déménagement', 'Post-construction', 'Bureaux', 'Airbnb / locations courte durée',
]
const EQUIPEMENTS = [
  'Aspirateur', 'Serpillière / vadrouille', 'Produits de nettoyage', 'Chiffons microfibre', 'Escabeau', 'Équipements industriels',
]

export default function PrestataireOnboarding() {
  const { profile, loading } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)

  // Étape 1
  const [nom, setNom]           = useState(profile?.displayName || '')
  const [telephone, setTelephone] = useState('')
  const [dateNaissance, setDateNaissance] = useState('')
  const [adresse, setAdresse]   = useState('')

  // Étape 2
  const [experience, setExperience] = useState('')
  const [typesNettoyage, setTypesNettoyage] = useState([])
  const [equipements, setEquipements] = useState([])
  const [references, setReferences] = useState('')
  const [motivation, setMotivation] = useState('')

  // Étape 3
  const [photoURL, setPhotoURL]     = useState('')
  const [idPhotoURL, setIdPhotoURL] = useState('')
  const [conditions, setConditions] = useState(false)
  const [uploadingPhoto, setUploadingPhoto]   = useState(false)
  const [uploadingId, setUploadingId]         = useState(false)

  const photoRef = useRef()
  const idRef    = useRef()

  if (loading) return null
  if (!profile) return <Navigate to="/login" replace />

  function toggleArray(arr, setArr, val) {
    setArr(arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val])
  }

  async function handleUploadPhoto(e, setter, setLoading) {
    const file = e.target.files[0]
    if (!file) return
    setLoading(true)
    try { setter(await uploadPhoto(file)) } finally { setLoading(false) }
  }

  function validateStep1() {
    return nom.trim() && telephone.trim() && dateNaissance && adresse.trim()
  }
  function validateStep2() {
    return experience && typesNettoyage.length > 0 && motivation.trim()
  }
  function validateStep3() {
    return photoURL && idPhotoURL && conditions
  }

  async function handleSubmit() {
    setSaving(true)
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        displayName: nom, nom,
        telephone, dateNaissance, adresse,
        experience, typesNettoyage, equipements, references, motivation,
        photoURL, idPhotoURL,
        status: 'pending_verification',
        onboardingCompletedAt: new Date().toISOString(),
      })
      navigate('/pending-verification')
    } finally {
      setSaving(false)
    }
  }

  const steps = [
    { n: 1, label: 'Informations' },
    { n: 2, label: 'Expérience' },
    { n: 3, label: 'Documents' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <main className="app-wrap" style={{ maxWidth: 600 }}>

        <div style={{ marginBottom: 28 }}><Logo size={22}/></div>
        <div className="page-head" style={{ marginBottom: 20 }}>
          <div>
            <p className="eyebrow">Inscription prestataire</p>
            <h1 className="page-title">Rejoindre <em>Vesta</em></h1>
            <p className="page-sub">Complétez votre dossier pour recevoir des missions.</p>
          </div>
        </div>

        <ol className="cp-steps" aria-label="Étapes">
          {steps.map(st => (
            <li key={st.n} data-state={step > st.n ? 'done' : step === st.n ? 'current' : 'todo'} aria-current={step === st.n ? 'step' : undefined}>
              <span className="cp-steps__dot">{step > st.n ? <Check size={12} strokeWidth={2.5}/> : st.n}</span>{st.label}
            </li>
          ))}
        </ol>

        {/* ── ÉTAPE 1 ── */}
        {step === 1 && (
          <Card>
            <SectionLabel>Informations personnelles</SectionLabel>
            <Input label="Prénom et nom complet" placeholder="Marie Dupont" value={nom} onChange={e => setNom(e.target.value)} />
            <Input label="Numéro de téléphone" type="tel" placeholder="514-000-0000" value={telephone} onChange={e => setTelephone(e.target.value)} />
            <Input label="Date de naissance" type="date" value={dateNaissance} onChange={e => setDateNaissance(e.target.value)} />
            <Input label="Adresse complète" placeholder="400 rue des Seigneurs, Montréal, H3J 1X8" value={adresse} onChange={e => setAdresse(e.target.value)} />
            <Button onClick={() => setStep(2)} disabled={!validateStep1()}>Continuer <ArrowRight size={16} strokeWidth={1.75}/></Button>
          </Card>
        )}

        {/* ── ÉTAPE 2 ── */}
        {step === 2 && (
          <Card>
            <SectionLabel>Expérience professionnelle</SectionLabel>

            <div style={{ marginBottom: 14 }}>
              <label className="ob-label">Années d'expérience</label>
              <select className="v-field" value={experience} onChange={e => setExperience(e.target.value)}>
                <option value="">Sélectionner</option>
                {['Moins de 1 an', '1-2 ans', '2-5 ans', '5-10 ans', 'Plus de 10 ans'].map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="ob-label">Types de nettoyage maîtrisés</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {TYPES_NETTOYAGE.map(t => (
                  <button key={t} className="v-chip" aria-pressed={typesNettoyage.includes(t)} onClick={() => toggleArray(typesNettoyage, setTypesNettoyage, t)}>{t}</button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="ob-label">Équipements possédés</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {EQUIPEMENTS.map(e => (
                  <button key={e} className="v-chip" aria-pressed={equipements.includes(e)} onClick={() => toggleArray(equipements, setEquipements, e)}>{e}</button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="ob-label">Références <span style={{ color:'var(--text-muted)', fontWeight:400 }}>(facultatif)</span></label>
              <textarea value={references} onChange={e => setReferences(e.target.value)} rows={3} placeholder="Nom et coordonnées d'anciens employeurs ou clients..." className="v-field" style={{ resize: 'none' }} />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label className="ob-label">Pourquoi rejoindre Vesta ?</label>
              <textarea value={motivation} onChange={e => setMotivation(e.target.value)} rows={4} placeholder="Parlez-nous de votre motivation et de ce qui vous distingue..." className="v-field" style={{ resize: 'none' }} />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <Button variant="outline" icon={ArrowLeft} onClick={() => setStep(1)}>Retour</Button>
              <Button onClick={() => setStep(3)} disabled={!validateStep2()}>Continuer <ArrowRight size={16} strokeWidth={1.75}/></Button>
            </div>
          </Card>
        )}

        {/* ── ÉTAPE 3 ── */}
        {step === 3 && (
          <Card>
            <SectionLabel>Documents</SectionLabel>

            {/* Photo de profil */}
            <div style={{ marginBottom: 20 }}>
              <label className="ob-label">Photo de profil *</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 72, height: 72, borderRadius: '50%', overflow: 'hidden', border: '1px solid var(--brown-line)', background: 'var(--bg-section)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {photoURL ? <img src={photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <UserRound size={28} strokeWidth={1.25} color="var(--brown)"/>}
                </div>
                <div>
                  <button onClick={() => photoRef.current.click()} disabled={uploadingPhoto}
                    className="v-btn v-btn--outline v-btn--sm">
                    {uploadingPhoto ? 'Envoi…' : photoURL ? 'Changer la photo' : 'Choisir une photo'}
                  </button>
                  {photoURL && <p style={{ fontSize: 13, color: 'var(--green)', marginTop: 6 }}>Photo ajoutée</p>}
                </div>
              </div>
              <input ref={photoRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={e => handleUploadPhoto(e, setPhotoURL, setUploadingPhoto)} />
            </div>

            <Divider />

            {/* Pièce d'identité */}
            <div style={{ marginBottom: 20, marginTop: 16 }}>
              <label className="ob-label">Pièce d'identité *</label>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>Passeport, permis de conduire ou carte d’identité, en photo ou en PDF.</p>
              <button onClick={() => idRef.current.click()} disabled={uploadingId}
                className="v-btn v-btn--block" style={{ minHeight: 52, border: `1px dashed ${idPhotoURL ? 'var(--green)' : 'var(--border-dark)'}`, background: idPhotoURL ? 'var(--green-light)' : 'var(--bg-input)', color: idPhotoURL ? 'var(--green)' : 'var(--text)' }}>
                {uploadingId ? 'Envoi en cours…' : idPhotoURL ? <><Check size={16} strokeWidth={2}/>Document ajouté</> : <><Paperclip size={16} strokeWidth={1.75}/>Ajouter la pièce d’identité</>}
              </button>
              <input ref={idRef} type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                onChange={e => handleUploadPhoto(e, setIdPhotoURL, setUploadingId)} />
            </div>

            <Divider />

            {/* Conditions */}
            <div style={{ marginBottom: 24, marginTop: 16 }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }} className="ob-check">
                <input type="checkbox" checked={conditions} onChange={e => setConditions(e.target.checked)}
                  style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--brown)', flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.6 }}>
                  J’accepte les <a href="/cgu" target="_blank" rel="noreferrer" style={{ color: 'var(--brown-dark)', fontWeight: 500 }}>conditions d’utilisation</a> de Vesta, notamment les politiques de qualité de service, de ponctualité et de respect des clients.
                </span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <Button variant="outline" icon={ArrowLeft} onClick={() => setStep(2)}>Retour</Button>
              <Button onClick={handleSubmit} loading={saving} disabled={!validateStep3()}>
                Envoyer mon dossier
              </Button>
            </div>
          </Card>
        )}

      </main>
    </div>
  )
}
