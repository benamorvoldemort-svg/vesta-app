import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function Lightbox({ url, onClose }) {
  useEffect(() => {
    if (!url) return
    const onKey = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [url, onClose])

  if (!url) return null
  return (
    <div role="dialog" aria-modal="true" aria-label="Photo en plein écran" onClick={onClose}
      style={{ position:'fixed', inset:0, zIndex:2000, background:'rgba(20,16,12,0.94)', display:'flex', alignItems:'center', justifyContent:'center', padding:16, animation:'fadeUp 0.2s var(--ease) both' }}>
      <button onClick={onClose} aria-label="Fermer" autoFocus
        style={{ position:'absolute', top:16, right:16, width:44, height:44, borderRadius:'50%', background:'rgba(255,255,255,0.12)', border:'1px solid rgba(255,255,255,0.18)', color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <X size={20} strokeWidth={1.75}/>
      </button>
      <img src={url} alt="" onClick={e => e.stopPropagation()}
        style={{ maxWidth:'100%', maxHeight:'90vh', borderRadius:10, objectFit:'contain', boxShadow:'0 24px 64px rgba(0,0,0,0.5)' }}/>
    </div>
  )
}
