import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { listenAllBookings, adminUpdateStatus } from '../firebase/bookingService'
import { listenPrestataires, listenClients, updatePrestataire } from '../firebase/workerService'
import { listenAllReviews } from '../firebase/reviewService'
import { logoutUser } from '../firebase/authService'
import { Card, Badge, SectionLabel, Toast, Header, PriceTag, Divider, Button } from '../components/ui'
import { useToast } from '../hooks/useToast'
import { LayoutDashboard, ClipboardList, UserCheck, Users, UserRound, Star, Repeat, Wallet, CalendarDays, Briefcase, Check, X } from 'lucide-react'
import { getServiceType } from '../config/services'
import { formatDate, formatTime } from '../utils/format'
import './admin.css'

function Avatar({ src, name, size = 36 }) {
  const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return src
    ? <img src={src} alt="" style={{ width:size, height:size, borderRadius:'50%', objectFit:'cover', border:'1px solid var(--border)', flexShrink:0 }}/>
    : <span aria-hidden="true" style={{ width:size, height:size, borderRadius:'50%', background:'var(--bg-section)', border:'1px solid var(--border)', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:size * 0.36, fontWeight:600, color:'var(--brown-dark)', flexShrink:0 }}>{initials}</span>
}

function Rating({ value, count }) {
  return <span style={{ display:'inline-flex', alignItems:'center', gap:4, fontWeight:600 }}><Star size={13} strokeWidth={1.75} fill="var(--brown)" color="var(--brown)"/>{value}{count !== undefined && <span style={{ color:'var(--text-muted)', fontWeight:400 }}>({count})</span>}</span>
}

function TypeCell({ b }) {
  const T = getServiceType(b)
  return <span style={{ display:'inline-flex', alignItems:'center', gap:6, color:'var(--text-muted)', whiteSpace:'nowrap' }}><T.icon size={14} strokeWidth={1.75} color="var(--brown)"/>{T.label} · {b.size || '—'}</span>
}

const STATUS_BADGE = {
  Requested: 'blue', Assigned: 'gold', InProgress: 'teal',
  Completed: 'default', cancelled: 'red', refused: 'default',
}
const STATUS_LABEL = {
  Requested: 'En attente', Assigned: 'Assignée', InProgress: 'En cours',
  Completed: 'Terminée', cancelled: 'Annulée', refused: 'Refusée',
}
const ALL_STATUSES = ['Requested', 'Assigned', 'InProgress', 'Completed', 'cancelled', 'refused']

function KPI({ icon, label, value, isPrice }) {
  const Icon = icon
  return (
    <div className="v-stat">
      <p className="v-stat__label"><Icon size={15} strokeWidth={1.75}/>{label}</p>
      <p className="v-stat__value">{isPrice ? `${Number(value).toLocaleString('fr-CA')} $` : value}</p>
    </div>
  )
}

export default function AdminDashboard() {
  const { profile } = useAuth()
  const [bookings, setBookings]         = useState([])
  const [prestataires, setPrestataires] = useState([])
  const [clients, setClients]           = useState([])
  const [reviews, setReviews]           = useState([])
  const [tab, setTab]                   = useState('overview')
  const [statusFilter, setStatusFilter] = useState('all')
  const { toast, notify } = useToast()
  const [rejectionInputs, setRejectionInputs] = useState({}) // uid → reason text

  useEffect(() => {
    const u1 = listenAllBookings(setBookings)
    const u2 = listenPrestataires(setPrestataires)
    const u3 = listenClients(setClients)
    const u4 = listenAllReviews(setReviews)
    return () => { u1(); u2(); u3(); u4() }
  }, [])

  // KPIs
  const now = new Date()
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const todayStr = now.toISOString().split('T')[0]

  const completedBookings = bookings.filter(b => b.status === 'Completed')
  const revenueTotal      = completedBookings.reduce((s, b) => s + (b.price || 0), 0) * 0.2
  const revenueMonth      = completedBookings
    .filter(b => (b.date || '').startsWith(thisMonth))
    .reduce((s, b) => s + (b.price || 0), 0) * 0.2
  const todayActive = bookings.filter(b => b.date === todayStr && ['Assigned', 'InProgress'].includes(b.status)).length

  // Filtered bookings
  const filteredBookings = statusFilter === 'all' ? bookings : bookings.filter(b => b.status === statusFilter)

  // Client booking counts
  const clientBookingCount = {}
  bookings.forEach(b => { if (b.clientId) clientBookingCount[b.clientId] = (clientBookingCount[b.clientId] || 0) + 1 })
  const clientLastBooking = {}
  bookings.forEach(b => { if (b.clientId) { if (!clientLastBooking[b.clientId] || b.date > clientLastBooking[b.clientId]) clientLastBooking[b.clientId] = b.date } })

  // Prestataire ratings
  const prestataireRating = {}
  const prestataireJobCount = {}
  reviews.forEach(r => {
    if (!prestataireRating[r.prestataireId]) prestataireRating[r.prestataireId] = []
    prestataireRating[r.prestataireId].push(r.rating)
  })
  completedBookings.forEach(b => {
    const pid = b.workerId || b.prestataireId
    if (pid) prestataireJobCount[pid] = (prestataireJobCount[pid] || 0) + 1
  })

  const pendingVerif = prestataires.filter(p => p.status === 'pending_verification')

  const TABS = [
    { k: 'overview',     l: 'Vue d’ensemble', icon: LayoutDashboard },
    { k: 'bookings',     l: 'Réservations', icon: ClipboardList, n: bookings.length },
    { k: 'verification', l: 'Vérification', icon: UserCheck, n: pendingVerif.length || undefined },
    { k: 'prestataires', l: 'Prestataires', icon: Users, n: prestataires.length },
    { k: 'clients',      l: 'Clients', icon: UserRound, n: clients.length },
    { k: 'reviews',      l: 'Avis', icon: Star, n: reviews.length },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Header userName={profile?.displayName} onLogout={logoutUser} role="Admin" />

      <main className="app-wrap" style={{ maxWidth:1200 }}>
        <div className="page-head">
          <div>
            <p className="eyebrow">Administration</p>
            <h1 className="page-title">Tableau de <em>bord</em></h1>
          </div>
        </div>

        <div className="ad-tabs-scroll">
          <div className="v-tabs" role="tablist" aria-label="Sections">
            {TABS.map(t => (
              <button key={t.k} role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)} style={{ whiteSpace:'nowrap' }}>
                <t.icon size={15} strokeWidth={1.75}/>{t.l}{t.n !== undefined && <span>{t.n}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* ── SECTION 1 : Vue d'ensemble ── */}
        {tab === 'overview' && (
          <div>
            <div className="v-stats" style={{ marginBottom: 36 }}>
              <KPI icon={ClipboardList} label="Réservations" value={bookings.length} />
              <KPI icon={Repeat} label="En cours aujourd’hui" value={todayActive} />
              <KPI icon={Wallet} label="Commission totale (20 %)" value={Math.round(revenueTotal)} isPrice />
              <KPI icon={CalendarDays} label="Commission ce mois" value={Math.round(revenueMonth)} isPrice />
              <KPI icon={UserRound} label="Clients" value={clients.length} />
              <KPI icon={Briefcase} label="Prestataires" value={prestataires.length} />
            </div>

            <SectionLabel>Réservations récentes</SectionLabel>
            <div className="v-table-wrap">
              <table className="v-table">
                <thead>
                  <tr>
                    {['Date', 'Lieu', 'Type', 'Prix', 'Statut'].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bookings.slice(0, 8).map(b => (
                    <tr key={b.id}>
                      <td style={{ color: 'var(--text-muted)', whiteSpace:'nowrap' }}>{formatDate(b.date)}</td>
                      <td style={{ fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.businessName || b.address}</td>
                      <td><TypeCell b={b}/></td>
                      <td><PriceTag amount={b.price} size="sm" /></td>
                      <td><Badge variant={STATUS_BADGE[b.status] ?? 'default'}>{STATUS_LABEL[b.status] ?? b.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── SECTION 2 : Réservations ── */}
        {tab === 'bookings' && (
          <div>
            {/* Filtres */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
              {['all', ...ALL_STATUSES].map(s => (
                <button key={s} className="v-chip" aria-pressed={statusFilter === s} onClick={() => setStatusFilter(s)}>
                  {s === 'all' ? 'Tous' : (STATUS_LABEL[s] ?? s)}
                </button>
              ))}
            </div>

            <div className="v-table-wrap">
              <table className="v-table">
                <thead>
                  <tr>
                    {['Date', 'Lieu', 'Client', 'Prestataire', 'Type', 'Prix', 'Statut', 'Action'].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map(b => (
                    <tr key={b.id}>
                      <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDate(b.date)} · {formatTime(b.time)}</td>
                      <td style={{ fontWeight: 600, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.businessName || b.address}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>{b.clientId?.slice(-6)}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>{(b.workerId || b.prestataireId)?.slice(-6) || '—'}</td>
                      <td><TypeCell b={b}/></td>
                      <td><PriceTag amount={b.price} size="sm" /></td>
                      <td><Badge variant={STATUS_BADGE[b.status] ?? 'default'}>{STATUS_LABEL[b.status] ?? b.status}</Badge></td>
                      <td>
                        {b.status !== 'Completed' && b.status !== 'cancelled' && b.status !== 'refused' && (
                          <select
                            defaultValue=""
                            onChange={e => { if (e.target.value) { adminUpdateStatus(b.id, e.target.value); notify(`Statut changé : ${STATUS_LABEL[e.target.value]}`); e.target.value = '' } }}
                            className="v-field" aria-label="Changer le statut" style={{ fontSize: 13, padding: '6px 10px', minHeight: 36, width: 'auto' }}>
                            <option value="" disabled>Changer</option>
                            {ALL_STATUSES.filter(s => s !== b.status).map(s => (
                              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredBookings.length === 0 && (
                <p style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: 14 }}>Aucune réservation pour ce filtre.</p>
              )}
            </div>
          </div>
        )}

        {/* ── SECTION VÉRIFICATION ── */}
        {tab === 'verification' && (
          <div>
            {/* Pending */}
            <SectionLabel>En attente de vérification ({pendingVerif.length})</SectionLabel>
            {pendingVerif.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>Aucun dossier en attente.</p>
            )}
            {pendingVerif.map(p => (
              <Card key={p.uid} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                  <Avatar src={p.photoURL} name={p.displayName || p.nom} size={56}/>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <p style={{ fontWeight: 700, fontSize: 15 }}>{p.displayName || p.nom || '—'}</p>
                      <Badge variant="gold">Nouveau dossier</Badge>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.email} · {p.telephone || '—'}</p>
                  </div>
                </div>

                <div className="ad-grid2" style={{ marginBottom: 12, fontSize: 13 }}>
                  {[
                    ['Téléphone', p.telephone],
                    ['Date de naissance', p.dateNaissance],
                    ['Adresse', p.adresse],
                    ['Expérience', p.experience],
                  ].map(([k, v]) => (
                    <div key={k} style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px' }}>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 3 }}>{k}</p>
                      <p style={{ color: 'var(--text)', fontWeight: 500 }}>{v || '—'}</p>
                    </div>
                  ))}
                </div>

                {p.typesNettoyage?.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Types maîtrisés</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {p.typesNettoyage.map(t => <span key={t} className="cp-tag-plain">{t}</span>)}
                    </div>
                  </div>
                )}

                {p.motivation && (
                  <div style={{ marginBottom: 12, background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px' }}>
                    <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Motivation</p>
                    <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.6 }}>{p.motivation}</p>
                  </div>
                )}

                {p.idPhotoURL && (
                  <div style={{ marginBottom: 12 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Pièce d'identité</p>
                    <img src={p.idPhotoURL} alt="ID" style={{ maxWidth: '100%', maxHeight: 180, borderRadius: 8, border: '1px solid var(--border)', objectFit: 'contain', cursor: 'pointer' }}
                      onClick={() => window.open(p.idPhotoURL, '_blank')} />
                  </div>
                )}

                {p.references && (
                  <div style={{ marginBottom: 12, background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px' }}>
                    <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Références</p>
                    <p style={{ fontSize: 13, color: 'var(--text)' }}>{p.references}</p>
                  </div>
                )}

                {/* Refus avec raison */}
                <div style={{ marginBottom: 12 }}>
                  <label htmlFor={`reject-${p.uid}`} style={{ display:'block', fontSize:13, fontWeight:500, marginBottom:6 }}>Raison du refus <span style={{ color:'var(--text-muted)', fontWeight:400 }}>(facultatif)</span></label>
                  <textarea id={`reject-${p.uid}`} className="v-field" placeholder="Ce qui manque au dossier"
                    value={rejectionInputs[p.uid] || ''}
                    onChange={e => setRejectionInputs(prev => ({ ...prev, [p.uid]: e.target.value }))}
                    rows={2} style={{ resize:'none' }}/>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <Button variant="green" icon={Check} className="flex-1" onClick={async () => { await updatePrestataire(p.uid, { status: 'active' }); notify(`${p.displayName || 'Prestataire'} approuvé.`) }}>Approuver</Button>
                  <Button variant="danger" icon={X} className="flex-1" onClick={async () => { await updatePrestataire(p.uid, { status: 'rejected', rejectionReason: rejectionInputs[p.uid] || '' }); notify(`${p.displayName || 'Prestataire'} refusé.`) }}>Refuser</Button>
                </div>
              </Card>
            ))}

            <Divider />

            {/* Actifs & refusés */}
            {['active', 'rejected'].map(st => {
              const group = prestataires.filter(p => p.status === st)
              if (!group.length) return null
              return (
                <div key={st} style={{ marginTop: 20 }}>
                  <SectionLabel>{st === 'active' ? `Prestataires actifs (${group.length})` : `Refusés (${group.length})`}</SectionLabel>
                  {group.map(p => (
                    <Card key={p.uid} style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
                      <Avatar src={p.photoURL} name={p.displayName || p.nom} size={36}/>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontWeight: 600, fontSize: 14 }}>{p.displayName || p.nom || '—'}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.email}</p>
                        {st === 'rejected' && p.rejectionReason && <p style={{ fontSize: 11, color: 'var(--red)', marginTop: 2 }}>Refus : {p.rejectionReason}</p>}
                      </div>
                      <Badge variant={st === 'active' ? 'teal' : 'red'}>{st === 'active' ? 'Actif' : 'Refusé'}</Badge>
                    </Card>
                  ))}
                </div>
              )
            })}
          </div>
        )}

        {/* ── SECTION 3 : Prestataires ── */}
        {tab === 'prestataires' && (
          <div>
            <div className="v-table-wrap">
              <table className="v-table">
                <thead>
                  <tr>
                    {['', 'Nom', 'Courriel', 'Note', 'Missions', 'Disponible', 'Action'].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prestataires.map(p => {
                    const ratings = prestataireRating[p.uid] || []
                    const avg = ratings.length ? (ratings.reduce((s, r) => s + r, 0) / ratings.length).toFixed(1) : '—'
                    const jobs = prestataireJobCount[p.uid] || 0
                    return (
                      <tr key={p.uid}>
                        <td>
                          <Avatar src={p.photoURL} name={p.displayName || p.nom} size={32}/>
                        </td>
                        <td style={{ fontWeight: 600 }}>{p.displayName || p.nom || '—'}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{p.email}</td>
                        <td>
                          {ratings.length > 0
                            ? <Rating value={avg.replace('.', ',')} count={ratings.length}/>
                            : <span style={{ color: 'var(--text-muted)' }}>—</span>
                          }
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{jobs}</td>
                        <td>
                          <Badge variant={p.disponible ? 'teal' : 'default'}>{p.disponible ? 'Oui' : 'Non'}</Badge>
                        </td>
                        <td>
                          <button
                            onClick={async () => {
                              await updatePrestataire(p.uid, { disponible: !p.disponible })
                              notify(`${p.displayName || 'Prestataire'} : ${!p.disponible ? 'disponible' : 'indisponible'}.`)
                            }}
                            className="v-btn v-btn--outline v-btn--sm">
                            {p.disponible ? 'Désactiver' : 'Activer'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {prestataires.length === 0 && (
                <p style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: 14 }}>Aucun prestataire inscrit.</p>
              )}
            </div>
          </div>
        )}

        {/* ── SECTION 4 : Clients ── */}
        {tab === 'clients' && (
          <div>
            <div className="v-table-wrap">
              <table className="v-table">
                <thead>
                  <tr>
                    {['Nom', 'Courriel', 'Réservations', 'Dernière réservation'].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {clients.map(c => (
                    <tr key={c.uid}>
                      <td style={{ fontWeight: 600 }}>{c.displayName || c.nom || '—'}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{c.email}</td>
                      <td>
                        <span style={{ fontWeight: 600 }}>
                          {clientBookingCount[c.uid] || 0}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{clientLastBooking[c.uid] ? formatDate(clientLastBooking[c.uid]) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {clients.length === 0 && (
                <p style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: 14 }}>Aucun client inscrit.</p>
              )}
            </div>
          </div>
        )}

        {/* ── SECTION 5 : Reviews ── */}
        {tab === 'reviews' && (
          <div>
            <div className="v-table-wrap">
              <table className="v-table">
                <thead>
                  <tr>
                    {['Client', 'Prestataire', 'Note', 'Commentaire', 'Date'].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reviews.map(r => (
                    <tr key={r.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>{r.clientId?.slice(-6)}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>{r.prestataireId?.slice(-6)}</td>
                      <td><Rating value={`${r.rating}/5`}/></td>
                      <td style={{ color: 'var(--text)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.comment || <em style={{ color: 'var(--text-muted)' }}>Sans commentaire</em>}
                      </td>
                      <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {r.createdAt?.toDate ? r.createdAt.toDate().toLocaleDateString('fr-CA') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {reviews.length === 0 && (
                <p style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: 14 }}>Aucun avis pour l'instant.</p>
              )}
            </div>
          </div>
        )}

      </main>
      <Toast message={toast.msg} show={toast.show} />
    </div>
  )
}
