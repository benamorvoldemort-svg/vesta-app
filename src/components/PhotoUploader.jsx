import { useState, useRef } from 'react'
import { uploadPhoto } from '../firebase/photoService'
import { Camera, X } from 'lucide-react'
import Lightbox from './Lightbox'

export default function PhotoUploader({ label, photos, onPhotosChange, maxPhotos = 5 }) {
  const [uploading, setUploading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState(null)
  const inputRef = useRef(null)

  async function handleFiles(e) {
    const files = Array.from(e.target.files).slice(0, maxPhotos - photos.length)
    if (!files.length) return
    setUploading(true); setFailed(false)
    try {
      const urls = await Promise.all(files.map(uploadPhoto))
      onPhotosChange([...photos, ...urls])
    } catch {
      setFailed(true)
    }
    setUploading(false)
    e.target.value = ''
  }

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:10 }}>
        <p style={{ fontSize:14, fontWeight:600 }}>{label}</p>
        <span style={{ fontSize:12, color:'var(--text-muted)' }}>{photos.length} sur {maxPhotos}</span>
      </div>

      {photos.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(88px, 1fr))', gap:8, marginBottom:10 }}>
          {photos.map((url, i) => (
            <div key={url + i} style={{ position:'relative', aspectRatio:'1' }}>
              <button className="v-photo" onClick={() => setLightboxUrl(url)} aria-label={`Agrandir la photo ${i + 1}`}
                style={{ width:'100%', height:'100%', border:'1px solid var(--border)', borderRadius:8, padding:0, cursor:'zoom-in' }}>
                <img src={url} alt=""/>
              </button>
              <button onClick={() => onPhotosChange(photos.filter((_, k) => k !== i))} aria-label={`Retirer la photo ${i + 1}`}
                style={{ position:'absolute', top:4, right:4, width:28, height:28, borderRadius:'50%', background:'rgba(30,24,19,0.72)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <X size={14} color="#fff"/>
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length < maxPhotos && (
        <>
          <input ref={inputRef} type="file" accept="image/*" capture="environment" multiple onChange={handleFiles} style={{ display:'none' }}/>
          <button onClick={() => inputRef.current?.click()} disabled={uploading}
            className="v-btn v-btn--block"
            style={{ minHeight:52, border:'1px dashed var(--border-dark)', background: uploading ? 'var(--brown-light)' : 'var(--bg-input)', color: uploading ? 'var(--brown-dark)' : 'var(--text)' }}>
            {uploading
              ? <><span aria-hidden="true" style={{ width:14, height:14, border:'2px solid currentColor', borderRightColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>Envoi des photos…</>
              : <><Camera size={16} strokeWidth={1.75}/>Prendre ou choisir une photo</>}
          </button>
          {failed && <p role="alert" style={{ fontSize:13, color:'var(--red)', marginTop:8 }}>L’envoi a échoué. Vérifiez votre connexion et réessayez.</p>}
        </>
      )}
      <Lightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />
    </div>
  )
}
