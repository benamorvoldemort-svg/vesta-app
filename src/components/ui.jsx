import { Check, LogOut, UserRound } from 'lucide-react'

export function Logo({ size = 22, tone = 'ink', onClick }) {
  const color = tone === 'light' ? 'var(--text-on-ink)' : 'var(--text)'
  const ring = tone === 'light' ? 'var(--brown-bright)' : 'var(--brown)'
  return (
    <span onClick={onClick} style={{ display:'inline-flex', alignItems:'center', gap:10, cursor: onClick ? 'pointer' : 'default', color }}>
      <span aria-hidden="true" style={{
        width:size + 8, height:size + 8, borderRadius:'50%', border:`1px solid ${ring}`,
        display:'inline-flex', alignItems:'center', justifyContent:'center',
        fontFamily:'var(--font-display)', fontStyle:'italic', fontWeight:500, fontSize:size * 0.78, color:ring, lineHeight:1,
      }}>V</span>
      <span style={{ fontFamily:'var(--font-display)', fontSize:size, fontWeight:500, letterSpacing:'0.01em', lineHeight:1 }}>Vesta</span>
    </span>
  )
}

export function Card({ children, className = '', onClick, style = {} }) {
  return (
    <div onClick={onClick}
      className={`v-card ${onClick ? 'v-card--link' : ''} ${className}`}
      style={{ padding:'22px 24px', ...style }}>
      {children}
    </div>
  )
}

const BADGE = {
  default: { background:'var(--bg-section)', color:'var(--text-muted)', dot:'var(--text-dim)' },
  gold:    { background:'var(--brown-light)', color:'var(--brown-dark)', dot:'var(--brown)' },
  teal:    { background:'var(--green-light)', color:'var(--green)', dot:'var(--green)' },
  red:     { background:'var(--red-light)', color:'var(--red)', dot:'var(--red)' },
  blue:    { background:'var(--blue-light)', color:'var(--blue)', dot:'var(--blue)' },
}

export function Badge({ children, variant = 'default' }) {
  const s = BADGE[variant] || BADGE.default
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 10px', borderRadius:999, fontSize:12, fontWeight:500, background:s.background, color:s.color, whiteSpace:'nowrap' }}>
      <span aria-hidden="true" style={{ width:6, height:6, borderRadius:'50%', background:s.dot }}/>
      {children}
    </span>
  )
}

export function Button({ children, onClick, variant = 'primary', className = '', disabled = false, loading = false, size = 'md', block = true, type = 'button', icon }) {
  const Icon = icon
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading}
      className={`v-btn v-btn--${variant} v-btn--${size} ${block ? 'v-btn--block' : ''} ${className}`}>
      {loading
        ? <><span aria-hidden="true" style={{ width:14, height:14, border:'2px solid currentColor', borderRightColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite', display:'inline-block' }}/>Un instant…</>
        : <>{Icon && <Icon size={16} strokeWidth={1.75} aria-hidden="true"/>}{children}</>}
    </button>
  )
}

export function Input({ label, hint, id, ...props }) {
  const fieldId = id || (label ? `f-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined)
  return (
    <div style={{ marginBottom:16 }}>
      {label && <label htmlFor={fieldId} style={{ display:'block', fontSize:13, color:'var(--text)', marginBottom:6, fontWeight:500 }}>{label}</label>}
      <input id={fieldId} className="v-field" {...props}/>
      {hint && <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:6 }}>{hint}</p>}
    </div>
  )
}

export function Select({ label, children, id, ...props }) {
  const fieldId = id || (label ? `s-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined)
  return (
    <div style={{ marginBottom:16 }}>
      {label && <label htmlFor={fieldId} style={{ display:'block', fontSize:13, color:'var(--text)', marginBottom:6, fontWeight:500 }}>{label}</label>}
      <select id={fieldId} className="v-field" {...props}>{children}</select>
    </div>
  )
}

export function SectionLabel({ children, className = '', aside }) {
  return (
    <div className={className} style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', gap:12, marginBottom:14 }}>
      <h3 style={{ fontFamily:'var(--font-body)', fontSize:14, fontWeight:600, color:'var(--text)', letterSpacing:0, lineHeight:1.3 }}>{children}</h3>
      {aside && <span style={{ fontSize:12, color:'var(--text-muted)' }}>{aside}</span>}
    </div>
  )
}

export function Divider({ space = 24 }) {
  return <div role="separator" style={{ height:1, background:'var(--border)', margin:`${space}px 0` }}/>
}

export function StatusTracker({ steps, currentStatus }) {
  const currentIdx = steps.findIndex(s => s.key === currentStatus)
  return (
    <ol style={{ listStyle:'none', display:'flex', flexDirection:'column' }}>
      {steps.map((step, i) => {
        const isDone = i < currentIdx, isCurrent = i === currentIdx
        return (
          <li key={step.key} style={{ display:'flex', gap:14, position:'relative', paddingBottom: i < steps.length - 1 ? 18 : 0 }}>
            {i < steps.length - 1 && <span aria-hidden="true" style={{ position:'absolute', left:9, top:22, bottom:2, width:1, background: isDone ? 'var(--text)' : 'var(--border)' }}/>}
            <span aria-hidden="true" style={{
              width:19, height:19, borderRadius:'50%', flexShrink:0, marginTop:1,
              background: isDone ? 'var(--text)' : 'var(--bg-card)',
              border: `1px solid ${isDone || isCurrent ? 'var(--text)' : 'var(--border-dark)'}`,
              display:'flex', alignItems:'center', justifyContent:'center', zIndex:1,
            }}>
              {isDone && <Check size={11} strokeWidth={2.5} color="var(--bg)"/>}
              {isCurrent && <span style={{ width:7, height:7, borderRadius:'50%', background:'var(--brown)' }}/>}
            </span>
            <div>
              <p style={{ fontSize:14, fontWeight: isCurrent ? 600 : 500, color: isCurrent || isDone ? 'var(--text)' : 'var(--text-dim)' }}>{step.label}</p>
              {isCurrent && step.desc && <p style={{ fontSize:13, color:'var(--text-muted)', marginTop:2 }}>{step.desc}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function LiveDot() {
  return <span style={{ display:'inline-block', width:8, height:8, borderRadius:'50%', background:'var(--green)', animation:'pulse 2s infinite', flexShrink:0 }}/>
}

export function PriceTag({ amount, size = 'lg' }) {
  const sizes = { sm:17, md:22, lg:30, xl:38 }
  return (
    <span style={{ fontFamily:'var(--font-display)', fontWeight:500, fontSize:sizes[size], color:'var(--text)', letterSpacing:'-0.01em', fontVariantNumeric:'lining-nums', whiteSpace:'nowrap' }}>
      {amount}<span style={{ fontSize:'0.62em', marginLeft:2, color:'var(--text-muted)' }}>$</span>
    </span>
  )
}

export function Toast({ message, show }) {
  return (
    <div role="status" aria-live="polite" style={{
      position:'fixed', bottom:28, left:'50%', transform:`translateX(-50%) translateY(${show ? 0 : 16}px)`,
      background:'var(--bg-ink)', color:'var(--text-on-ink)', padding:'12px 18px', borderRadius:'var(--radius-sm)',
      fontWeight:500, fontSize:14, boxShadow:'var(--shadow-md)', zIndex:9998,
      transition:'transform 240ms var(--ease), opacity 200ms var(--ease)', opacity: show ? 1 : 0,
      maxWidth:'calc(100vw - 32px)', pointerEvents:'none', display:'flex', alignItems:'center', gap:10,
    }}>
      <span aria-hidden="true" style={{ width:6, height:6, borderRadius:'50%', background:'var(--brown-bright)', flexShrink:0 }}/>
      {message}
    </div>
  )
}

export function Header({ userName, onLogout, onProfile, role }) {
  const initials = (userName || '').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <header style={{ background:'rgba(248,244,238,0.92)', backdropFilter:'blur(12px)', WebkitBackdropFilter:'blur(12px)', borderBottom:'1px solid var(--border)', position:'sticky', top:0, zIndex:50, flexShrink:0 }}>
      <div style={{ maxWidth:1200, margin:'0 auto', padding:'0 var(--gutter)', height:60, display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12, minWidth:0 }}>
          <Logo size={20}/>
          {role && <span style={{ fontSize:12, color:'var(--text-muted)', borderLeft:'1px solid var(--border)', paddingLeft:12, whiteSpace:'nowrap' }}>{role}</span>}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:6, minWidth:0 }}>
          {onProfile && (
            <button onClick={onProfile} className="v-btn v-btn--sm" style={{ background:'transparent', color:'var(--text)', gap:10, paddingLeft:6 }} aria-label="Mon profil">
              <span aria-hidden="true" style={{ width:30, height:30, borderRadius:'50%', background:'var(--bg-section)', border:'1px solid var(--border)', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:600, color:'var(--brown-dark)' }}>
                {initials || <UserRound size={14}/>}
              </span>
              {userName && <span className="hide-sm" style={{ maxWidth:140, overflow:'hidden', textOverflow:'ellipsis' }}>{userName}</span>}
            </button>
          )}
          {onLogout && (
            <button onClick={onLogout} className="v-btn v-btn--sm" style={{ background:'transparent', color:'var(--text-muted)' }} aria-label="Se déconnecter" title="Se déconnecter">
              <LogOut size={16} strokeWidth={1.75}/>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
