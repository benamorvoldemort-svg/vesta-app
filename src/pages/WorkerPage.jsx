import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listenAvailableBookings, listenWorkerActiveBooking, listenWorkerCompletedBookings, acceptBooking, refuseBooking, startBooking, completeBooking, updateBookingPhotos, createNextRecurringBooking } from '../firebase/bookingService'
import { listenPrestataireReviews } from '../firebase/reviewService'
import { logoutUser } from '../firebase/authService'
import { requestNotificationPermission, onForegroundMessage } from '../firebase/notificationService'
import { Card, Button, Badge, SectionLabel, StatusTracker, Toast, Header, PriceTag } from '../components/ui'
import VestaMap from '../components/VestaMap'
import ChatDrawer from '../components/ChatDrawer'
import PhotoUploader from '../components/PhotoUploader'
import { List, Map, BarChart3, Check, X, MessageCircle, MapPin, CalendarDays, Clock, Timer, Ruler, Star, Wallet, Briefcase, Award, ShieldCheck, Flame, Gem, Inbox, Play } from 'lucide-react'
import { formatDate, formatTime, formatHours, formatMoney } from '../utils/format'
import './worker.css'
import { useToast } from '../hooks/useToast'
import { SERVICE_LIST, getServiceType, getEstimatedHours, getExtraLabels } from '../config/services'

const DAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

function StatCard({ icon, label, value, sub }) {
  const Icon = icon
  return (
    <div className="v-stat">
      <p className="v-stat__label"><Icon size={15} strokeWidth={1.75}/>{label}</p>
      <p className="v-stat__value">{value}</p>
      {sub && <p className="v-stat__sub">{sub}</p>}
    </div>
  )
}

function StatsView({ completedBookings, reviews, profile }) {
  const now = new Date()
  const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - now.getDay()); startOfWeek.setHours(0,0,0,0)
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const weekJobs = completedBookings.filter(b => b.date && new Date(b.date) >= startOfWeek)
  const monthJobs = completedBookings.filter(b => b.date && new Date(b.date) >= startOfMonth)

  const weekRevenue = weekJobs.reduce((s, b) => s + (b.price || 0) * 0.8, 0)
  const monthRevenue = monthJobs.reduce((s, b) => s + (b.price || 0) * 0.8, 0)
  const totalRevenue = completedBookings.reduce((s, b) => s + (b.price || 0) * 0.8, 0)
  const weekHours = weekJobs.reduce((s, b) => s + (b.estimatedHours || getEstimatedHours(b)), 0)

  const dayCounts = Array(7).fill(0)
  monthJobs.forEach(b => { if (b.date) dayCounts[new Date(`${b.date}T12:00:00`).getDay()]++ })
  const bestDay = monthJobs.length > 0 ? DAY_NAMES[dayCounts.indexOf(Math.max(...dayCounts))] : '—'

  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : 0
  const createdAt = profile?.onboardingCompletedAt ? new Date(profile.onboardingCompletedAt) : null
  const accountDays = createdAt ? Math.floor((now - createdAt) / 86400000) : 0

  const badges = [
    profile?.status === 'active'              && { icon: ShieldCheck, label: 'Vérifié', desc: 'Dossier approuvé' },
    avgRating >= 4.8 && reviews.length >= 5   && { icon: Award, label: 'Très bien noté', desc: 'Note de 4,8 ou plus' },
    weekJobs.length >= 5                      && { icon: Flame, label: 'Semaine chargée', desc: '5 missions ou plus' },
    accountDays >= 30                         && { icon: Gem, label: 'Fidèle', desc: 'Actif depuis 30 jours' },
  ].filter(Boolean)

  return (
    <div className="wp-scroll">
      <div className="wp-inner">
        {badges.length > 0 && (
          <div className="wp-badges">
            {badges.map(b => (
              <div key={b.label} className="wp-badge">
                <b.icon size={16} strokeWidth={1.75}/>
                <div><p>{b.label}</p><small>{b.desc}</small></div>
              </div>
            ))}
          </div>
        )}

        <h2 className="wp-h">Cette semaine</h2>
        <div className="v-stats">
          <StatCard icon={Briefcase} label="Missions" value={weekJobs.length}/>
          <StatCard icon={Wallet} label="Revenus" value={formatMoney(weekRevenue)} sub="80 % du prix des missions"/>
          <StatCard icon={Timer} label="Heures estimées" value={formatHours(weekHours.toFixed(1))}/>
        </div>

        <h2 className="wp-h">Ce mois-ci</h2>
        <div className="v-stats">
          <StatCard icon={Briefcase} label="Missions" value={monthJobs.length}/>
          <StatCard icon={Wallet} label="Revenus" value={formatMoney(monthRevenue)}/>
          <StatCard icon={CalendarDays} label="Meilleur jour" value={bestDay}/>
        </div>

        <h2 className="wp-h">Depuis le début</h2>
        <div className="v-stats">
          <StatCard icon={Briefcase} label="Missions" value={completedBookings.length}/>
          <StatCard icon={Wallet} label="Revenus" value={formatMoney(totalRevenue)}/>
          <StatCard icon={Star} label="Note moyenne" value={reviews.length ? avgRating.toFixed(1).replace('.', ',') : '—'} sub={reviews.length ? `${reviews.length} avis` : 'Aucun avis'}/>
        </div>

        {completedBookings.length === 0 && (
          <p className="wp-empty-note">Terminez votre première mission pour voir vos statistiques.</p>
        )}
      </div>
    </div>
  )
}

const STEPS = [
  { key:'Assigned',     label:'Photos avant',      desc:'Ajoutez au moins une photo avant de commencer.' },
  { key:'InProgress',   label:'Ménage en cours',   desc:'Ajoutez les photos après pour terminer.' },
  { key:'photos_after', label:'Photos après',      desc:'Vous pouvez terminer la mission.' },
  { key:'Completed',    label:'Mission terminée' },
]

export default function WorkerPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [jobs, setJobs] = useState([])
  const [activeJob, setActiveJob] = useState(null)
  const [selectedJob, setSelectedJob] = useState(null)
  const [loading, setLoading] = useState(false)
  const { toast, notify } = useToast()
  const [workerLocation, setWorkerLocation] = useState(null)
  const [mobileView, setMobileView] = useState('list') // 'list' | 'map' | 'stats'
  const [showChat, setShowChat] = useState(false)
  const [reviews, setReviews] = useState([])
  const [completedBookings, setCompletedBookings] = useState([])
  const [typeFilter, setTypeFilter] = useState('all')
  const visibleJobs = typeFilter === 'all' ? jobs : jobs.filter(j => getServiceType(j).key === typeFilter)

  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => setWorkerLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setWorkerLocation({ lat: 45.4909, lng: -73.5698 })
    )
  }, [])

  useEffect(() => {
    if (!profile) return
    const u1 = profile.disponible !== false
      ? listenAvailableBookings(setJobs)
      : (() => { setJobs([]); return () => {} })()
    const u2 = listenWorkerActiveBooking(profile.uid, setActiveJob)
    const u3 = listenPrestataireReviews(profile.uid, setReviews)
    const u4 = listenWorkerCompletedBookings(profile.uid, setCompletedBookings)
    return () => { u1(); u2(); u3(); u4() }
  }, [profile])

  useEffect(() => {
    if (!profile) return
    requestNotificationPermission(profile.uid)
    const unsub = onForegroundMessage((payload) => {
      notify(payload.notification?.title || 'Nouvelle mission disponible.')
    })
    return unsub
  }, [profile])

  useEffect(() => {
    window.vestaTakeJob = (jobId) => handleAccept(jobId)
    return () => delete window.vestaTakeJob
  }, [jobs, profile])

  async function handleAccept(jobId) {
    setLoading(true)
    await acceptBooking(jobId, profile.uid)
    setSelectedJob(null)
    setMobileView('list')
    notify('Mission acceptée.')
    setLoading(false)
  }

  async function handleRefuse(jobId) {
    setLoading(true)
    await refuseBooking(jobId)
    setSelectedJob(null)
    setLoading(false)
  }

  async function handleStart() {
    setLoading(true)
    await startBooking(activeJob.id)
    notify('Ménage commencé.')
    setLoading(false)
  }



  async function handleComplete() {
    setLoading(true)
    await completeBooking(activeJob.id)
    const next = await createNextRecurringBooking(activeJob)
    setActiveJob(null)
    if (next) {
      notify(`Mission terminée. Prochain ménage créé pour le ${formatDate(next.date)}.`)
    } else {
      notify('Mission terminée.')
    }
    setLoading(false)
  }

  if (profile?.status === 'pending_verification') return (
    <div className="wp-center">
      <Card style={{ textAlign:'center', maxWidth:400, padding:'48px 28px' }}>
        <span className="wp-ring"><Clock size={22} strokeWidth={1.5}/></span>
        <h1 style={{ fontSize:30, margin:'20px 0 10px' }}>Compte en <em style={{ color:'var(--brown)' }}>vérification</em></h1>
        <p style={{ color:'var(--text-muted)', marginBottom:24 }}>Notre équipe vérifie votre dossier. Vous pourrez accepter des missions dès qu’il est approuvé.</p>
        <Button variant="outline" onClick={logoutUser}>Se déconnecter</Button>
      </Card>
    </div>
  )

  const missionStatus = !activeJob ? null
    : activeJob.status === 'InProgress' && (activeJob.photosAfter?.length > 0) ? 'photos_after'
    : activeJob.status
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  const TABS = [
    { key:'list', label:'Missions', icon: List, count: visibleJobs.length },
    { key:'map', label:'Carte', icon: Map },
    { key:'stats', label:'Statistiques', icon: BarChart3 },
  ]

  return (
    <div className="wp">
      <Header userName={profile?.displayName} onLogout={logoutUser} onProfile={() => navigate('/profile')} role="Prestataire" />

      {!activeJob && (
        <div className="wp-bar">
          <div className="wp-bar__row">
            <div className="v-tabs" role="tablist" aria-label="Vues">
              {TABS.map(t => (
                <button key={t.key} role="tab" aria-selected={mobileView===t.key} onClick={() => setMobileView(t.key)}>
                  <t.icon size={15} strokeWidth={1.75}/>{t.label}{t.count !== undefined && <span>{t.count}</span>}
                </button>
              ))}
            </div>
            {reviews.length > 0 && (
              <p className="wp-rating"><Star size={14} strokeWidth={1.75} fill="var(--brown)" color="var(--brown)"/><b>{avg.toFixed(1).replace('.', ',')}</b> · {reviews.length} avis</p>
            )}
          </div>
        </div>
      )}

      {activeJob && (
        <div className="wp-scroll">
          <div className="wp-inner">
            <p className="eyebrow">Mission en cours</p>
            <Card style={{ padding:0, marginTop:14 }}>
              <div className="wp-job__head">
                <span className="wp-job__icon">{(() => { const I = getServiceType(activeJob).icon; return <I size={18} strokeWidth={1.5}/> })()}</span>
                <div style={{ flex:1, minWidth:0 }}>
                  <p className="wp-job__kind">{getServiceType(activeJob).label} · {activeJob.size}</p>
                  <h1 className="wp-job__title">{activeJob.businessName || activeJob.address}</h1>
                  <p className="wp-job__meta">
                    {activeJob.businessName && <span><MapPin size={13} strokeWidth={1.75}/>{activeJob.address}</span>}
                    <span><CalendarDays size={13} strokeWidth={1.75}/>{formatDate(activeJob.date)}</span>
                    <span><Clock size={13} strokeWidth={1.75}/>{formatTime(activeJob.time)}</span>
                    <span><Timer size={13} strokeWidth={1.75}/>environ {formatHours(activeJob.estimatedHours || getEstimatedHours(activeJob))}</span>
                  </p>
                </div>
                <PriceTag amount={activeJob.price} size="md"/>
              </div>
              {activeJob.extras?.length > 0 && <div className="wp-job__extras">Options : {getExtraLabels(activeJob).join(' · ')}</div>}
              <div className="wp-job__body">
                <StatusTracker steps={STEPS} currentStatus={missionStatus}/>
              </div>
              <div className="wp-job__body">
                {activeJob.status==='Assigned' && <>
                  <PhotoUploader label="Photos avant" photos={activeJob.photosBefore || []} onPhotosChange={async (urls) => { await updateBookingPhotos(activeJob.id, 'photosBefore', urls) }}/>
                  {activeJob.photosBefore?.length > 0 && <div style={{ marginTop:14 }}><Button onClick={handleStart} loading={loading} icon={Play}>Commencer le ménage</Button></div>}
                </>}
                {activeJob.status==='InProgress' && <>
                  <PhotoUploader label="Photos après" photos={activeJob.photosAfter || []} onPhotosChange={async (urls) => { await updateBookingPhotos(activeJob.id, 'photosAfter', urls) }}/>
                  {activeJob.photosAfter?.length > 0 && <div style={{ marginTop:14 }}><Button variant="green" onClick={handleComplete} loading={loading} icon={Check}>Terminer la mission</Button></div>}
                </>}
              </div>
              <div className="wp-job__actions">
                <Button variant="outline" size="sm" block={false} icon={MessageCircle} onClick={() => setShowChat(true)}>Écrire au client</Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {!activeJob && mobileView==='list' && (
        <div className="wp-scroll">
          <div className="wp-inner">
            <div className="wp-filters" role="group" aria-label="Filtrer par type">
              {[{ key:'all', label:'Tous' }, ...SERVICE_LIST.map(t => ({ key:t.key, label:t.label, icon:t.icon }))].map(f => (
                <button key={f.key} className="v-chip" onClick={() => setTypeFilter(f.key)} aria-pressed={typeFilter===f.key}>
                  {f.icon && <f.icon size={14} strokeWidth={1.75}/>}{f.label}
                </button>
              ))}
            </div>
            {visibleJobs.length===0 ? (
              <Card className="wp-empty">
                <span className="wp-ring"><Inbox size={22} strokeWidth={1.5}/></span>
                <h2>Aucune mission disponible</h2>
                <p>Les nouvelles demandes apparaissent ici en temps réel.</p>
              </Card>
            ) : visibleJobs.map((job) => {
              const T = getServiceType(job)
              const open = selectedJob?.id === job.id
              return (
                <Card key={job.id} style={{ padding:0, marginBottom:10 }}>
                  <button className="wp-offer" onClick={()=>setSelectedJob(open ? null : job)} aria-expanded={open}>
                    <span className="wp-job__icon"><T.icon size={18} strokeWidth={1.5}/></span>
                    <span style={{ flex:1, minWidth:0 }}>
                      <span className="wp-job__kind">{T.label} · {job.size}</span>
                      <span className="wp-offer__title">{job.businessName || job.address}</span>
                      <span className="wp-job__meta">
                        {job.businessName && <span><MapPin size={13} strokeWidth={1.75}/>{job.address}</span>}
                        <span><CalendarDays size={13} strokeWidth={1.75}/>{formatDate(job.date)}</span>
                        <span><Clock size={13} strokeWidth={1.75}/>{formatTime(job.time)}</span>
                        <span><Timer size={13} strokeWidth={1.75}/>{formatHours(job.estimatedHours || getEstimatedHours(job))}</span>
                      </span>
                    </span>
                    <span className="wp-offer__price"><PriceTag amount={job.price} size="md"/><small>vous recevez {formatMoney(job.price * 0.8)}</small></span>
                  </button>
                  {open && (
                    <div className="wp-job__actions">
                      {job.extras?.length > 0 && <p className="wp-offer__extras">Options : {getExtraLabels(job).join(' · ')}</p>}
                      <Button size="sm" block={false} icon={Check} onClick={()=>handleAccept(job.id)} loading={loading}>Accepter</Button>
                      <Button variant="ghost" size="sm" block={false} icon={X} onClick={()=>handleRefuse(job.id)} loading={loading}>Refuser</Button>
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {!activeJob && mobileView==='stats' && (
        <StatsView completedBookings={completedBookings} reviews={reviews} profile={profile} />
      )}

      {!activeJob && mobileView==='map' && (
        <div style={{ flex:1, position:'relative' }}>
          <VestaMap
            jobs={visibleJobs}
            onJobSelect={(job) => { setSelectedJob(job); setMobileView('list') }}
            selectedJob={selectedJob}
            workerLocation={workerLocation}
            onAccept={handleAccept}
          />
        </div>
      )}

      {showChat && activeJob && (
        <ChatDrawer bookingId={activeJob.id} profile={profile} onClose={() => setShowChat(false)}/>
      )}

      <Toast message={toast.msg} show={toast.show}/>
    </div>
  )
}
