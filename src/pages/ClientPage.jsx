import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createBooking, listenClientBookings, cancelBooking, stopRecurrence } from '../firebase/bookingService'
import { logoutUser } from '../firebase/authService'
import { Card, Button, Input, Select, SectionLabel, StatusTracker, Badge, Toast, Header, PriceTag, Divider } from '../components/ui'
import { ArrowLeft, ArrowRight, Check, CreditCard, MessageCircle, Plus, Repeat, Star, CalendarDays, MapPin, Clock } from 'lucide-react'
import './client.css'
import ChatDrawer from '../components/ChatDrawer'
import ReviewModal from '../components/ReviewModal'
import Lightbox from '../components/Lightbox'
import { useToast } from '../hooks/useToast'
import { SERVICE_TYPES, SERVICE_LIST, RECURRENCES, getServiceType, getExtraLabels } from '../config/services'

const createCheckoutSession = () => new Promise(resolve => setTimeout(() => resolve({ success: true }), 1200))

const STEPS = [
  { key:'Requested',  label:'Demande envoyée',     desc:'Nous cherchons un prestataire disponible.' },
  { key:'Assigned',   label:'Prestataire assigné', desc:'Il se présentera à l’heure prévue.' },
  { key:'InProgress', label:'Ménage en cours',     desc:'Les photos avant sont dans votre réservation.' },
  { key:'Completed',  label:'Ménage terminé',      desc:'Les photos après sont disponibles.' },
]
const STATUS = {
  Requested:  { label:'En attente', variant:'blue' },
  Assigned:   { label:'Assignée',   variant:'gold' },
  InProgress: { label:'En cours',   variant:'teal' },
  Completed:  { label:'Terminée',   variant:'default' },
  cancelled:  { label:'Annulée',    variant:'red' },
  refused:    { label:'En attente', variant:'blue' },
}
const FORM_STEPS = ['Détails', 'Confirmation', 'Réservé']

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(`${iso}T12:00:00`)
  if (isNaN(d)) return iso
  return d.toLocaleDateString('fr-CA', { weekday:'short', day:'numeric', month:'long' })
}
function formatTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':')
  return `${parseInt(h, 10)} h${m && m !== '00' ? ` ${m}` : ''}`
}

export default function ClientPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [view, setView] = useState('bookings')
  const [bookings, setBookings] = useState([])
  const [step, setStep] = useState(1)
  const [serviceType, setServiceType] = useState('residential')
  const service = SERVICE_TYPES[serviceType]
  const [size, setSize] = useState(service.sizes[0])
  const [extras, setExtras] = useState({})
  const [form, setForm] = useState({ address:'', postalCode:'', date:'', time:service.defaultTime, businessName:'' })
  const [paying, setPaying] = useState(false)
  const { toast, notify } = useToast()
  const [chatBookingId, setChatBookingId] = useState(null)
  const [reviewBooking, setReviewBooking] = useState(null)
  const [confirmCancelId, setConfirmCancelId] = useState(null)
  const [lightboxUrl, setLightboxUrl] = useState(null)
  const [recurrence, setRecurrence] = useState(RECURRENCES[0])
  const [confirmStopId, setConfirmStopId] = useState(null)
  const selectedExtras = service.extras.filter(e => extras[e.key])
  const baseTotal = size.price + selectedExtras.reduce((s, e) => s + e.price, 0)
  const discount = recurrence.discount > 0 ? Math.round(baseTotal * recurrence.discount / 100) : 0
  const total = baseTotal - discount

  useEffect(() => { if (!profile) return; return listenClientBookings(profile.uid, setBookings) }, [profile])

  function selectServiceType(key) {
    if (key === serviceType) return
    const next = SERVICE_TYPES[key]
    setServiceType(key)
    setSize(next.sizes[0])
    setExtras({})
    setForm(f => ({ ...f, time: next.defaultTime }))
  }

  function validateStep1() {
    if (!form.address || !form.date) return 'Indiquez l’adresse et la date du ménage.'
    if (service.requiresBusinessName && !form.businessName.trim()) return 'Indiquez le nom du restaurant.'
    return null
  }

  async function handleCancel(bookingId) {
    const booking = bookings.find(b => b.id === bookingId)
    if (booking?.date && booking?.time) {
      const serviceTime = new Date(`${booking.date}T${booking.time}:00`)
      const hoursUntil = (serviceTime - Date.now()) / 3600000
      if (hoursUntil < 12) {
        notify('Annulation impossible à moins de 12 heures du ménage.')
        setConfirmCancelId(null)
        return
      }
      await cancelBooking(bookingId)
      setConfirmCancelId(null)
      if (hoursUntil < 24) {
        notify('Réservation annulée, remboursement de 50 %.')
      } else {
        notify('Réservation annulée, remboursement complet.')
      }
    } else {
      await cancelBooking(bookingId)
      setConfirmCancelId(null)
      notify('Réservation annulée.')
    }
  }

  async function handlePay() {
    const error = validateStep1()
    if (error) { notify(error); return }
    setPaying(true)
    await createCheckoutSession()
    await createBooking(profile.uid, {
      serviceType,
      ...(service.requiresBusinessName ? { businessName: form.businessName.trim() } : {}),
      address: form.address, postalCode: form.postalCode,
      size: size.label, estimatedHours: size.hours,
      extras: selectedExtras.map(e => e.key),
      price: total, date: form.date, time: form.time,
      recurrence: recurrence.key,
      recurrenceDiscount: recurrence.discount,
      recurrenceActive: recurrence.key !== 'once',
    })
    setStep(3); notify('Réservation confirmée.'); setPaying(false)
  }

  function reset() {
    setStep(1); setServiceType('residential'); setSize(SERVICE_TYPES.residential.sizes[0]); setExtras({})
    setForm({ address:'', postalCode:'', date:'', time:SERVICE_TYPES.residential.defaultTime, businessName:'' })
    setRecurrence(RECURRENCES[0]); setView('bookings')
  }


  const firstName = profile?.displayName?.split(' ')[0]
  const active = bookings.filter(b => !['Completed', 'cancelled'].includes(b.status))
  const past = bookings.filter(b => ['Completed', 'cancelled'].includes(b.status))

  function startNew() { setView('new'); setStep(1); window.scrollTo({ top:0 }) }

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)' }}>
      <Header userName={profile?.displayName} onLogout={logoutUser} onProfile={() => navigate('/profile')} />

      <main className={`app-wrap ${view === 'new' && step < 3 ? 'app-wrap--wide' : ''}`}>

        <div className="cp-top">
          <div>
            <p className="eyebrow">Espace client</p>
            <h1 className="cp-title">{view === 'new' ? <>Nouvelle <em>réservation</em></> : <>Bonjour, <em>{firstName}</em></>}</h1>
          </div>
          <div className="cp-tabs" role="tablist" aria-label="Sections">
            <button role="tab" aria-selected={view === 'bookings'} onClick={() => { setView('bookings'); setStep(1) }}>Mes réservations{bookings.length > 0 && <span>{bookings.length}</span>}</button>
            <button role="tab" aria-selected={view === 'new'} onClick={startNew}><Plus size={15} strokeWidth={1.75}/>Réserver</button>
          </div>
        </div>

        {view === 'bookings' && (
          <div className="animate-fade-up">
            {bookings.length === 0 ? (
              <Card className="cp-empty">
                <span className="cp-empty__ring"><CalendarDays size={22} strokeWidth={1.5}/></span>
                <h2>Aucune réservation pour l’instant</h2>
                <p>Réservez un ménage pour votre logement ou votre restaurant. Le prix final est affiché avant le paiement.</p>
                <Button onClick={startNew} block={false} icon={Plus}>Réserver un ménage</Button>
              </Card>
            ) : (
              <>
                {active.length > 0 && <BookingGroup title="À venir" count={active.length}>
                  {active.map((b, i) => renderBooking(b, i))}
                </BookingGroup>}
                {past.length > 0 && <BookingGroup title="Historique" count={past.length}>
                  {past.map((b, i) => renderBooking(b, i))}
                </BookingGroup>}
              </>
            )}
          </div>
        )}

        {view === 'new' && (
          <div className="animate-fade-up">
            <ol className="cp-steps" aria-label="Étapes">
              {FORM_STEPS.map((label, i) => {
                const n = i + 1
                return (
                  <li key={label} data-state={step > n ? 'done' : step === n ? 'current' : 'todo'} aria-current={step === n ? 'step' : undefined}>
                    <span className="cp-steps__dot">{step > n ? <Check size={12} strokeWidth={2.5}/> : n}</span>
                    {label}
                  </li>
                )
              })}
            </ol>

            {step === 1 && (
              <div className="cp-form">
                <div className="cp-form__main">
                  <Card>
                    <SectionLabel>Type de ménage</SectionLabel>
                    <div className="cp-types">
                      {SERVICE_LIST.map(t => (
                        <button key={t.key} className="v-choice cp-type" onClick={() => selectServiceType(t.key)} aria-pressed={serviceType === t.key}>
                          <span className="cp-type__icon"><t.icon size={20} strokeWidth={1.5}/></span>
                          <span className="cp-type__name">{t.label}</span>
                          <span className="cp-type__tag">{t.tagline}</span>
                          <span className="cp-type__from">dès {t.sizes[0].price} $</span>
                        </button>
                      ))}
                    </div>

                    <Divider/>
                    <SectionLabel>{service.requiresBusinessName ? 'Établissement' : 'Adresse'}</SectionLabel>
                    {service.requiresBusinessName && (
                      <Input label="Nom du restaurant" placeholder="Bistro du Canal" value={form.businessName} onChange={e=>setForm(f=>({...f,businessName:e.target.value}))}/>
                    )}
                    <div className="cp-row">
                      <div style={{ flex:2 }}><Input label="Adresse" placeholder={service.addressPlaceholder} autoComplete="street-address" value={form.address} onChange={e=>setForm(f=>({...f,address:e.target.value}))}/></div>
                      <div style={{ flex:1 }}><Input label="Code postal" placeholder="H3J 1X8" autoComplete="postal-code" value={form.postalCode} onChange={e=>setForm(f=>({...f,postalCode:e.target.value}))}/></div>
                    </div>

                    <Divider space={8}/>
                    <SectionLabel aside={`Durée estimée : ${String(size.hours).replace('.', ',')} h`}>{service.sizeLabel}</SectionLabel>
                    <div className="cp-sizes" style={{ gridTemplateColumns:`repeat(${service.sizes.length}, minmax(0,1fr))` }}>
                      {service.sizes.map(s => (
                        <button key={s.label} className="v-choice cp-size" onClick={()=>setSize(s)} aria-pressed={size.label===s.label}>
                          <span className="cp-size__name">{s.label}</span>
                          {s.detail && <span className="cp-size__detail">{s.detail}</span>}
                          <span className="cp-size__price">{s.price} $</span>
                        </button>
                      ))}
                    </div>

                    <Divider/>
                    <SectionLabel>Fréquence</SectionLabel>
                    <div className="cp-recur">
                      {RECURRENCES.map(r => (
                        <button key={r.key} className="v-choice cp-recur__item" onClick={() => setRecurrence(r)} aria-pressed={recurrence.key===r.key}>
                          <span>{r.label}</span>
                          {r.discount > 0 ? <em>−{r.discount} %</em> : <small>Prix régulier</small>}
                        </button>
                      ))}
                    </div>

                    <Divider/>
                    <SectionLabel aside="Facultatif">Options</SectionLabel>
                    <div className="cp-extras">
                      {service.extras.map(o => (
                        <button key={o.key} className="v-chip" onClick={()=>setExtras(e=>({...e,[o.key]:!e[o.key]}))} aria-pressed={!!extras[o.key]}>
                          <o.icon size={15} strokeWidth={1.75}/>{o.label}<span style={{ opacity:0.65 }}>+{o.price} $</span>
                        </button>
                      ))}
                    </div>

                    <Divider/>
                    <SectionLabel>Date et heure</SectionLabel>
                    <div className="cp-row">
                      <div style={{ flex:1 }}><Input label="Date" type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/></div>
                      <div style={{ flex:1 }}>
                        <Select label="Heure d’arrivée" value={form.time} onChange={e=>setForm(f=>({...f,time:e.target.value}))}>
                          {service.timeSlots.map(t=><option key={t} value={t}>{formatTime(t)}</option>)}
                        </Select>
                      </div>
                    </div>
                    {serviceType === 'restaurant' && (
                      <p className="cp-note">Créneaux après la fermeture, tôt le matin ou entre deux services.</p>
                    )}
                  </Card>
                </div>

                <aside className="cp-form__side">
                  <Summary service={service} size={size} extras={selectedExtras} recurrence={recurrence} baseTotal={baseTotal} discount={discount} total={total} date={form.date} time={form.time}>
                    <Button size="lg" onClick={()=>{ const err = validateStep1(); if(err){notify(err);return} setStep(2); window.scrollTo({ top:0 }) }}>Continuer <ArrowRight size={16} strokeWidth={1.75}/></Button>
                  </Summary>
                </aside>
              </div>
            )}

            {step === 2 && (
              <div className="cp-form">
                <div className="cp-form__main">
                  <Card>
                    <h2 className="cp-h2">Vérifiez votre réservation</h2>
                    <dl className="cp-dl">
                      {[
                        ['Type', service.label],
                        ...(service.requiresBusinessName ? [['Établissement', form.businessName]] : []),
                        ['Adresse', [form.address, form.postalCode].filter(Boolean).join(', ')],
                        [serviceType === 'restaurant' ? 'Taille' : 'Logement', size.detail ? `${size.label} (${size.detail})` : size.label],
                        ['Options', selectedExtras.map(e=>e.label).join(', ') || 'Aucune'],
                        ['Fréquence', recurrence.label],
                        ['Date', formatDate(form.date)],
                        ['Arrivée', formatTime(form.time)],
                      ].map(([k,v])=>(<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
                    </dl>
                    <p className="cp-note" style={{ marginTop:20 }}>Annulation sans frais jusqu’à 24 heures avant le ménage, remboursement de 50 % entre 12 et 24 heures.</p>
                  </Card>
                </div>
                <aside className="cp-form__side">
                  <Summary service={service} size={size} extras={selectedExtras} recurrence={recurrence} baseTotal={baseTotal} discount={discount} total={total} date={form.date} time={form.time}>
                    <Button size="lg" onClick={handlePay} loading={paying} icon={CreditCard}>Payer {total} $</Button>
                    <Button variant="outline" onClick={()=>setStep(1)} icon={ArrowLeft}>Modifier</Button>
                  </Summary>
                </aside>
              </div>
            )}

            {step === 3 && (
              <Card className="cp-done">
                <span className="cp-done__ring"><Check size={26} strokeWidth={1.75}/></span>
                <h2>Réservation <em>confirmée</em></h2>
                <p>Votre demande est envoyée aux prestataires disponibles près de chez vous. Vous suivez son avancement dans vos réservations.</p>
                {recurrence.key !== 'once' && (
                  <div className="cp-done__recur">
                    <Repeat size={18} strokeWidth={1.5}/>
                    <span><b>{recurrence.label}, −{recurrence.discount} %.</b> Le prochain ménage est créé automatiquement après chaque visite.</span>
                  </div>
                )}
                <Button onClick={reset} block={false}>Voir mes réservations</Button>
              </Card>
            )}
          </div>
        )}
      </main>

      {chatBookingId && <ChatDrawer bookingId={chatBookingId} profile={profile} onClose={() => setChatBookingId(null)}/>}
      <Lightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />
      {reviewBooking && <ReviewModal booking={reviewBooking} clientId={profile.uid} onClose={() => setReviewBooking(null)}/>}
      <Toast message={toast.msg} show={toast.show}/>
    </div>
  )

  function renderBooking(b, i) {
    const type = getServiceType(b)
    const status = STATUS[b.status] || { label:b.status, variant:'default' }
    const isOpen = b.status !== 'Completed' && b.status !== 'cancelled'
    const canCancel = b.status === 'Requested' || b.status === 'Assigned'
    const isRecurring = b.recurrence && b.recurrence !== 'once'
    return (
      <Card key={b.id} className={`cp-booking animate-fade-up stagger-${Math.min(i+1,5)}`} style={{ padding:0 }}>
        <div className="cp-booking__head">
          <span className="cp-booking__icon"><type.icon size={18} strokeWidth={1.5}/></span>
          <div style={{ flex:1, minWidth:0 }}>
            <p className="cp-booking__kind">{type.label} · {b.size}</p>
            <h3 className="cp-booking__title">{b.businessName || b.address}</h3>
            <p className="cp-booking__meta">
              {b.businessName && <span><MapPin size={13} strokeWidth={1.75}/>{b.address}</span>}
              <span><CalendarDays size={13} strokeWidth={1.75}/>{formatDate(b.date)}</span>
              <span><Clock size={13} strokeWidth={1.75}/>{formatTime(b.time)}</span>
            </p>
          </div>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>

        <div className="cp-booking__bar">
          <div className="cp-booking__tags">
            {isRecurring && <span className="cp-tag" data-off={!b.recurrenceActive}><Repeat size={12} strokeWidth={2}/>{b.recurrenceActive ? `Récurrent${b.recurrenceDiscount ? ` −${b.recurrenceDiscount} %` : ''}` : 'Récurrence arrêtée'}</span>}
            {b.extras?.length > 0 && <span className="cp-booking__extras">{getExtraLabels(b).join(' · ')}</span>}
          </div>
          <PriceTag amount={b.price} size="md"/>
        </div>

        {isOpen && (
          <div className="cp-booking__body">
            <StatusTracker steps={STEPS} currentStatus={b.status === 'refused' ? 'Requested' : b.status}/>
          </div>
        )}

        {(b.photosBefore?.length > 0 || b.photosAfter?.length > 0) && (
          <div className="cp-booking__body">
            {[['Photos avant', b.photosBefore], ['Photos après', b.photosAfter]].filter(([,l]) => l?.length).map(([label, list]) => (
              <div key={label} style={{ marginBottom:14 }}>
                <p className="cp-photos__label">{label} <span>{list.length}</span></p>
                <div className="cp-photos">
                  {list.map((url, k) => (
                    <button key={k} className="v-photo" onClick={() => setLightboxUrl(url)} aria-label={`Agrandir ${label.toLowerCase()} ${k + 1}`}>
                      <img src={url} alt=""/>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {(isOpen || (b.status === 'Completed' && !b.reviewed)) && (
          <div className="cp-booking__actions">
            {confirmCancelId === b.id ? (
              <div className="cp-confirm" data-tone="red">
                <p>Annuler cette réservation ?</p>
                <div><Button variant="danger" size="sm" block={false} onClick={() => handleCancel(b.id)}>Oui, annuler</Button><Button variant="ghost" size="sm" block={false} onClick={() => setConfirmCancelId(null)}>Garder</Button></div>
              </div>
            ) : confirmStopId === b.id ? (
              <div className="cp-confirm">
                <p>Arrêter les prochains ménages automatiques ?</p>
                <div><Button size="sm" block={false} onClick={async () => { await stopRecurrence(b.id); setConfirmStopId(null); notify('Récurrence arrêtée.') }}>Oui, arrêter</Button><Button variant="ghost" size="sm" block={false} onClick={() => setConfirmStopId(null)}>Garder</Button></div>
              </div>
            ) : (
              <>
                {isOpen && <Button variant="outline" size="sm" block={false} icon={MessageCircle} onClick={() => setChatBookingId(b.id)}>Écrire au prestataire</Button>}
                {b.status === 'Completed' && !b.reviewed && <Button size="sm" block={false} icon={Star} onClick={() => setReviewBooking(b)}>Laisser un avis</Button>}
                <span style={{ flex:1 }}/>
                {canCancel && isRecurring && b.recurrenceActive && <button className="cp-textbtn" onClick={() => setConfirmStopId(b.id)}>Arrêter la récurrence</button>}
                {canCancel && <button className="cp-textbtn" data-tone="red" onClick={() => setConfirmCancelId(b.id)}>Annuler</button>}
              </>
            )}
          </div>
        )}
      </Card>
    )
  }
}

function BookingGroup({ title, count, children }) {
  return (
    <section style={{ marginBottom:36 }}>
      <h2 className="cp-group">{title}<span>{count}</span></h2>
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>{children}</div>
    </section>
  )
}

function Summary({ service, size, extras, recurrence, baseTotal, discount, total, date, time, children }) {
  return (
    <div className="v-card cp-summary">
      <p className="cp-summary__kind"><service.icon size={15} strokeWidth={1.75}/>{service.label}</p>
      <p className="cp-summary__when">{date ? `${formatDate(date)} · ${formatTime(time)}` : 'Date à choisir'}</p>
      <div className="cp-summary__rows">
        <div><span>{size.label}{size.detail ? ` (${size.detail})` : ''}</span><span>{size.price} $</span></div>
        {extras.map(e => <div key={e.key}><span>{e.label}</span><span>{e.price} $</span></div>)}
        {discount > 0 && <div className="is-discount"><span>{recurrence.label} (−{recurrence.discount} %)</span><span>−{discount} $</span></div>}
      </div>
      <div className="cp-summary__total">
        <span>Total{recurrence.key !== 'once' ? ' par visite' : ''}<small>Taxes incluses</small></span>
        <span>{discount > 0 && <s>{baseTotal} $</s>}<PriceTag amount={total} size="xl"/></span>
      </div>
      <div className="cp-summary__actions">{children}</div>
    </div>
  )
}
