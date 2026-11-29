import { useState, useEffect, useRef } from 'react'
import { listenMessages, sendMessage } from '../firebase/chatService'
import { X, ArrowUp, MessageCircle } from 'lucide-react'

const ROLE_LABEL = { prestataire: 'Prestataire', worker: 'Prestataire', client: 'Client', admin: 'Équipe Vesta' }

export default function ChatDrawer({ bookingId, profile, onClose }) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)
  const otherRole = profile.role === 'client' ? 'le prestataire' : 'le client'

  useEffect(() => { if (bookingId) return listenMessages(bookingId, setMessages) }, [bookingId])
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])
  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSend() {
    if (!text.trim() || sending) return
    setSending(true)
    await sendMessage(bookingId, { uid: profile.uid, displayName: profile.displayName, role: profile.role, text: text.trim() })
    setText('')
    setSending(false)
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Messagerie" style={{ position:'fixed', inset:0, zIndex:1000, background:'rgba(30,24,19,0.4)', display:'flex', justifyContent:'flex-end' }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ width:'100%', maxWidth:460, height:'100%', background:'var(--bg)', display:'flex', flexDirection:'column', boxShadow:'var(--shadow-md)', animation:'fadeUp 0.25s var(--ease) both' }}>
        <div style={{ background:'var(--bg-card)', borderBottom:'1px solid var(--border)', padding:'0 16px 0 20px', height:64, display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
          <div>
            <p style={{ fontFamily:'var(--font-display)', fontSize:22, lineHeight:1.1 }}>Messagerie</p>
            <p style={{ fontSize:12, color:'var(--text-muted)' }}>Avec {otherRole} de cette réservation</p>
          </div>
          <button onClick={onClose} aria-label="Fermer la messagerie" className="v-btn v-btn--sm" style={{ width:44, padding:0, background:'transparent', color:'var(--text-muted)' }}>
            <X size={20} strokeWidth={1.75}/>
          </button>
        </div>

        <div style={{ flex:1, overflowY:'auto', padding:'20px 16px', display:'flex', flexDirection:'column', gap:12 }}>
          {messages.length === 0 && (
            <div style={{ textAlign:'center', padding:'56px 16px', color:'var(--text-muted)' }}>
              <span style={{ width:52, height:52, borderRadius:'50%', border:'1px solid var(--brown-line)', color:'var(--brown)', display:'inline-flex', alignItems:'center', justifyContent:'center' }}><MessageCircle size={20} strokeWidth={1.5}/></span>
              <p style={{ fontSize:15, color:'var(--text)', fontWeight:500, marginTop:16 }}>Aucun message</p>
              <p style={{ fontSize:13, marginTop:4 }}>Précisez un code d’accès, un stationnement ou une consigne.</p>
            </div>
          )}
          {messages.map(msg => {
            const isMe = msg.uid === profile.uid
            return (
              <div key={msg.id} style={{ display:'flex', flexDirection:'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                {!isMe && <p style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4, paddingLeft:2 }}>{msg.displayName} · {ROLE_LABEL[msg.role] || 'Client'}</p>}
                <div style={{
                  maxWidth:'82%', padding:'10px 14px', fontSize:14, lineHeight:1.5, whiteSpace:'pre-wrap', overflowWrap:'anywhere',
                  background: isMe ? 'var(--text)' : 'var(--bg-card)', color: isMe ? 'var(--bg)' : 'var(--text)',
                  border: isMe ? 'none' : '1px solid var(--border)',
                  borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                }}>{msg.text}</div>
                <p style={{ fontSize:11, color:'var(--text-dim)', marginTop:4, padding:'0 2px' }}>
                  {msg.createdAt?.toDate?.()?.toLocaleTimeString('fr-CA', { hour:'2-digit', minute:'2-digit' }) || ''}
                </p>
              </div>
            )
          })}
          <div ref={bottomRef}/>
        </div>

        <div style={{ background:'var(--bg-card)', borderTop:'1px solid var(--border)', padding:12, display:'flex', gap:8, alignItems:'flex-end' }}>
          <label htmlFor="chat-input" className="sr-only">Message</label>
          <textarea id="chat-input" className="v-field" value={text} onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
            placeholder="Écrire un message" rows={1} style={{ flex:1, resize:'none', lineHeight:1.45 }}/>
          <button onClick={handleSend} disabled={!text.trim() || sending} aria-label="Envoyer"
            className="v-btn v-btn--primary" style={{ width:46, minHeight:46, padding:0, flexShrink:0 }}>
            <ArrowUp size={18} strokeWidth={2}/>
          </button>
        </div>
      </div>
    </div>
  )
}
