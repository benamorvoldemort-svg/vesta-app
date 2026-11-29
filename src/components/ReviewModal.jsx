import { useState, useEffect } from 'react'
import { Star, X } from 'lucide-react'
import { submitReview } from '../firebase/reviewService'
import { Button } from './ui'
import { formatDate } from '../utils/format'

const LABELS = ['', 'Décevant', 'Passable', 'Correct', 'Très bien', 'Excellent']

export default function ReviewModal({ booking, clientId, onClose }) {
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const shown = hovered || rating

  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSubmit() {
    if (!rating) return
    setLoading(true)
    await submitReview({ bookingId: booking.id, clientId, prestataireId: booking.workerId || booking.prestataireId, rating, comment })
    onClose()
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position:'fixed', inset:0, zIndex:1000, background:'rgba(30,24,19,0.45)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div className="v-card" style={{ width:'100%', maxWidth:460, padding:'28px 26px', boxShadow:'var(--shadow-md)', position:'relative', animation:'fadeUp 0.25s var(--ease) both' }}>
        <button onClick={onClose} aria-label="Fermer" className="v-btn v-btn--sm" style={{ position:'absolute', top:12, right:12, width:44, padding:0, background:'transparent', color:'var(--text-muted)' }}>
          <X size={18} strokeWidth={1.75}/>
        </button>
        <h2 id="review-title" style={{ fontSize:30 }}>Votre <em style={{ color:'var(--brown)' }}>avis</em></h2>
        <p style={{ fontSize:14, color:'var(--text-muted)', marginTop:6 }}>{booking.businessName || booking.address} · {formatDate(booking.date)}</p>

        <div role="radiogroup" aria-label="Note" style={{ display:'flex', gap:6, justifyContent:'center', margin:'28px 0 8px' }} onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} sur 5`} onClick={() => setRating(n)} onMouseEnter={() => setHovered(n)}
              style={{ background:'none', border:'none', cursor:'pointer', padding:6, transition:'transform 120ms var(--ease)', transform: shown >= n ? 'scale(1.06)' : 'none' }}>
              <Star size={34} strokeWidth={1.25} color={shown >= n ? 'var(--brown)' : 'var(--border-dark)'} fill={shown >= n ? 'var(--brown)' : 'transparent'}/>
            </button>
          ))}
        </div>
        <p style={{ textAlign:'center', fontSize:14, color: shown ? 'var(--brown-dark)' : 'var(--text-dim)', fontWeight:500, minHeight:22, marginBottom:20 }}>
          {shown ? LABELS[shown] : 'Choisissez une note'}
        </p>

        <label htmlFor="review-comment" style={{ display:'block', fontSize:13, fontWeight:500, marginBottom:6 }}>Commentaire <span style={{ color:'var(--text-muted)', fontWeight:400 }}>(facultatif)</span></label>
        <textarea id="review-comment" className="v-field" value={comment} onChange={e => setComment(e.target.value)} placeholder="Ponctualité, soin, résultat…" rows={3} style={{ resize:'none', marginBottom:20 }}/>

        <div style={{ display:'flex', gap:10 }}>
          <Button variant="outline" onClick={onClose} className="flex-1">Annuler</Button>
          <Button onClick={handleSubmit} loading={loading} disabled={!rating} className="flex-1">Envoyer l’avis</Button>
        </div>
      </div>
    </div>
  )
}
