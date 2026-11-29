import { useState } from 'react'
import { Link } from 'react-router-dom'

const STORAGE_KEY = 'vesta_cookie_consent'

function readConsent() {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return 'unavailable' }
}
function saveConsent(v) {
  try { localStorage.setItem(STORAGE_KEY, v) } catch { /* stockage indisponible */ }
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(() => !readConsent())

  function choose(v) { saveConsent(v); setVisible(false) }
  if (!visible) return null

  return (
    <div role="region" aria-label="Témoins (cookies)" style={{
      position:'fixed', bottom:16, left:16, right:16, zIndex:10000, maxWidth:640, margin:'0 auto',
      background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'var(--radius)',
      padding:'18px 20px', boxShadow:'var(--shadow-md)',
      display:'flex', alignItems:'center', justifyContent:'space-between', gap:16, flexWrap:'wrap',
      animation:'fadeUp 0.35s var(--ease) both',
    }}>
      <div style={{ flex:1, minWidth:220 }}>
        <p style={{ fontSize:14, fontWeight:600, marginBottom:4 }}>Témoins de navigation</p>
        <p style={{ fontSize:13, color:'var(--text-muted)', lineHeight:1.55 }}>
          Nous utilisons des témoins analytiques pour améliorer Vesta. Selon la Loi 25 du Québec, votre consentement est requis.{' '}
          <Link to="/confidentialite" className="v-link" style={{ color:'var(--brown-dark)', fontWeight:500 }}>Politique de confidentialité</Link>
        </p>
      </div>
      <div style={{ display:'flex', gap:8, flexShrink:0 }}>
        <button className="v-btn v-btn--outline v-btn--sm" onClick={() => choose('refused')}>Refuser</button>
        <button className="v-btn v-btn--primary v-btn--sm" onClick={() => choose('accepted')}>Accepter</button>
      </div>
    </div>
  )
}
