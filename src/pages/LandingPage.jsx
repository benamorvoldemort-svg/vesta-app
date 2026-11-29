import { useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { ArrowRight, Plus, ShieldCheck, Camera, MessageCircle, CalendarClock, Repeat } from 'lucide-react'
import { Logo, StatusTracker, PriceTag } from '../components/ui'
import { SERVICE_LIST, RECURRENCES } from '../config/services'
import './landing.css'

const MIN_PRICE = Math.min(...SERVICE_LIST.flatMap(t => t.sizes.map(s => s.price)))

const STEPS_HOW = [
  { title: 'Vous réservez', desc: 'Résidentiel ou restaurant, la taille, les options et le créneau. Le prix final est affiché avant de payer.' },
  { title: 'Un prestataire accepte', desc: 'Un prestataire vérifié de votre secteur prend la mission. Vous suivez chaque étape et pouvez lui écrire.' },
  { title: 'Vous recevez les photos', desc: 'Photos avant et après envoyées dans votre espace à la fin du ménage, puis vous laissez un avis.' },
]

const ASSURANCES = [
  { icon: ShieldCheck, title: 'Prestataires vérifiés', desc: "Identité et expérience vérifiées par notre équipe avant la première mission." },
  { icon: Camera, title: 'Photos avant et après', desc: 'Chaque mission est documentée, pièce par pièce.' },
  { icon: MessageCircle, title: 'Suivi et messagerie', desc: "Vous voyez l'avancement en direct et parlez au prestataire dans l'app." },
  { icon: CalendarClock, title: 'Annulation sans frais', desc: "Remboursement complet jusqu'à 24 heures avant le ménage." },
]

const FAQ = [
  { q: 'Comment fonctionne l’annulation ?', a: "Plus de 24 heures avant le ménage, vous êtes remboursé à 100 %. Entre 12 et 24 heures avant, à 50 %. À moins de 12 heures, la réservation ne peut plus être annulée." },
  { q: 'À quelle heure venez-vous dans un restaurant ?', a: "Après la fermeture (21 h à 23 h), tôt le matin (5 h à 7 h) ou entre deux services (14 h et 15 h). Un petit restaurant prend environ 3 heures, un grand environ 6 heures." },
  { q: 'Qui sont les prestataires ?', a: "Des professionnels indépendants. Chacun fournit une pièce d'identité, son expérience et ses spécialités, et notre équipe valide son profil avant qu'il puisse accepter une mission." },
  { q: 'Comment fonctionnent les ménages récurrents ?', a: "Choisissez chaque semaine, aux deux semaines ou chaque mois : le rabais de 10 %, 7 % ou 5 % s'applique à chaque visite. Le prochain ménage est créé après chaque visite, et vous arrêtez la récurrence quand vous voulez." },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const book = () => navigate('/login')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="lp" id="top">
      <a href="#main" className="sr-only">Aller au contenu</a>

      <nav className={`lp-nav ${scrolled ? 'is-scrolled' : ''}`} aria-label="Navigation principale">
        <div className="wrap lp-nav__row">
          <a href="#top" aria-label="Vesta, accueil" style={{ textDecoration: 'none' }}><Logo size={22}/></a>
          <ul className="lp-nav__links">
            <li><a href="#services">Services</a></li>
            <li><a href="#fonctionnement">Fonctionnement</a></li>
            <li><a href="#tarifs">Tarifs</a></li>
            <li><a href="#questions">Questions</a></li>
          </ul>
          <div className="lp-nav__actions">
            <button className="lp-nav__login v-link" onClick={() => navigate('/login')}>Connexion</button>
            <button className="v-btn v-btn--primary v-btn--md" onClick={book}>Réserver un ménage</button>
          </div>
        </div>
      </nav>

      <main id="main">
        {/* Héros */}
        <section className="lp-hero">
          <div className="wrap lp-hero__grid">
            <div data-enter>
              <span className="eyebrow">Montréal · Résidentiel et restaurants</span>
              <h1>Ménage de <em>logements</em> et de <em>restaurants</em> à&nbsp;Montréal.</h1>
              <p className="lp-hero__lead">
                Réservez en ligne en deux minutes. Un prestataire vérifié vient à l’heure choisie, de jour ou après la fermeture, et vous envoie les photos avant et après.
              </p>
              <div className="lp-hero__actions">
                <button className="v-btn v-btn--primary v-btn--lg" onClick={book}>Réserver un ménage <ArrowRight size={16} strokeWidth={1.75}/></button>
                <a className="v-btn v-btn--outline v-btn--lg" href="#tarifs">Voir les tarifs</a>
              </div>
              <dl className="lp-hero__facts">
                <div><dt>À partir de</dt><dd>{MIN_PRICE} $</dd></div>
                <div><dt>Taxes</dt><dd>incluses</dd></div>
                <div><dt>Annulation</dt><dd>sans frais à 24 h</dd></div>
              </dl>
            </div>

            <div className="lp-mock" data-enter aria-hidden="true">
              <div className="lp-mock__back"/>
              <div className="lp-mock__card">
                <div className="lp-mock__top">
                  <div>
                    <span className="lp-mock__kind"><ServiceIcon kind="restaurant"/> Restaurant · Moyen</span>
                    <p className="lp-mock__title">Bistro du Canal</p>
                    <p className="lp-mock__meta">Rue Notre-Dame Ouest · ce soir, 22 h</p>
                  </div>
                  <span style={{ display:'inline-flex', alignItems:'center', gap:6, fontSize:12, padding:'4px 10px', borderRadius:999, background:'var(--brown-light)', color:'var(--brown-dark)' }}>
                    <span style={{ width:6, height:6, borderRadius:'50%', background:'var(--brown)' }}/> Assignée
                  </span>
                </div>
                <div className="lp-mock__rows">
                  <div className="lp-mock__row"><span>Salle, cuisine, toilettes</span><span>289 $</span></div>
                  <div className="lp-mock__row"><span>Filtres de hotte</span><span>45 $</span></div>
                  <div className="lp-mock__row"><span>Chaque semaine</span><span>−10 %</span></div>
                </div>
                <div className="lp-mock__total"><span style={{ fontSize:14, color:'var(--text-muted)' }}>Total par visite</span><PriceTag amount={301} size="lg"/></div>
                <div className="lp-mock__track">
                  <StatusTracker currentStatus="Assigned" steps={[
                    { key:'Requested', label:'Demande envoyée' },
                    { key:'Assigned', label:'Prestataire assigné', desc:'Arrivée prévue à 22 h' },
                    { key:'InProgress', label:'Ménage en cours' },
                  ]}/>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services */}
        <section className="lp-section lp-section--tint" id="services">
          <div className="wrap">
            <div className="lp-head">
              <span className="eyebrow">Services</span>
              <h2>Deux services, une même <em>exigence</em>.</h2>
              <p>Un ménage complet pour votre logement, ou l’entretien de votre restaurant en dehors des heures d’ouverture.</p>
            </div>
            <div className="lp-services">
              {SERVICE_LIST.map(t => (
                <a key={t.key} className="v-card v-card--link lp-service" href="/login" onClick={e => { e.preventDefault(); book() }}>
                  <span className="lp-service__icon"><t.icon size={22} strokeWidth={1.5}/></span>
                  <h3>{t.label}</h3>
                  <p className="lp-service__tag">{t.tagline}</p>
                  <p className="lp-service__from">À partir de <strong>{t.sizes[0].price} $</strong></p>
                  <ul>
                    {t.includes.map((line, i) => <li key={line}><span className="num">{i + 1}</span>{line}</li>)}
                  </ul>
                  <span className="lp-service__cta">Réserver en {t.label.toLowerCase()} <ArrowRight size={16} strokeWidth={1.75}/></span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Fonctionnement */}
        <section className="lp-section lp-section--ink" id="fonctionnement">
          <div className="wrap">
            <div className="lp-head">
              <span className="eyebrow">Fonctionnement</span>
              <h2>Trois étapes, aucune <em>surprise</em>.</h2>
              <p>Le prix est fixé à la réservation. Vous suivez la mission en direct, du départ du prestataire jusqu’aux photos finales.</p>
            </div>
            <div className="lp-steps">
              {STEPS_HOW.map((s, i) => (
                <div className="lp-step" key={s.title}>
                  <span className="num">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              ))}
            </div>
            <div className="lp-assure">
              {ASSURANCES.map(a => (
                <div className="lp-assure__item" key={a.title}>
                  <a.icon size={22} strokeWidth={1.5}/>
                  <h4>{a.title}</h4>
                  <p>{a.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tarifs */}
        <section className="lp-section" id="tarifs">
          <div className="wrap">
            <div className="lp-head">
              <span className="eyebrow">Tarifs</span>
              <h2>Des prix fixes, <em>taxes incluses</em>.</h2>
              <p>Le prix dépend de la taille de l’espace. Ajoutez des options au besoin : le total est affiché avant le paiement.</p>
            </div>
            <div className="lp-prices">
              {SERVICE_LIST.map(t => (
                <div className="v-card lp-price" key={t.key}>
                  <div className="lp-price__head">
                    <h3><t.icon size={22} strokeWidth={1.5} color="var(--brown)"/>{t.label}</h3>
                    <span>par visite</span>
                  </div>
                  {t.sizes.map(s => (
                    <div className="lp-price__row" key={s.label}>
                      <div><b>{s.label}</b><small>{s.detail ? `${s.detail} · ` : ''}environ {String(s.hours).replace('.', ',')} h</small></div>
                      <span className="p">{s.price} $</span>
                    </div>
                  ))}
                  <p className="lp-price__extras">
                    <b>Options :</b> {t.extras.map(e => `${e.label.toLowerCase()} ${e.price} $`).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
            <div className="v-card lp-recur">
              <div><Repeat size={20} strokeWidth={1.5} color="var(--brown)"/>Rabais récurrence</div>
              {RECURRENCES.filter(r => r.discount > 0).map(r => (
                <div key={r.key}><span className="num">−{r.discount} %</span><small>{r.label}</small></div>
              ))}
            </div>
          </div>
        </section>

        {/* Questions */}
        <section className="lp-section lp-section--tint" id="questions">
          <div className="wrap lp-faq">
            <div className="lp-head">
              <span className="eyebrow">Questions</span>
              <h2>Questions <em>fréquentes</em>.</h2>
              <p>Annulation, horaires, prestataires et récurrence : l’essentiel avant de réserver.</p>
            </div>
            <div>
              {FAQ.map(f => (
                <details key={f.q}>
                  <summary>{f.q}<Plus size={20} strokeWidth={1.5}/></summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-close">
        <div className="wrap">
          <div className="lp-close__row">
            <div>
              <h2>Votre prochain ménage, <em>réservé en deux minutes</em>.</h2>
              <p>Logement ou restaurant, à partir de {MIN_PRICE} $ taxes incluses.</p>
            </div>
            <button className="v-btn v-btn--on-ink v-btn--lg" onClick={book}>Réserver un ménage <ArrowRight size={16} strokeWidth={1.75}/></button>
          </div>
          <div className="lp-foot">
            <Logo size={20} tone="light"/>
            <nav aria-label="Liens du pied de page">
              <a href="#services">Services</a>
              <a href="#tarifs">Tarifs</a>
              <Link to="/cgu">Conditions d’utilisation</Link>
              <Link to="/confidentialite">Confidentialité</Link>
            </nav>
            <span>© {new Date().getFullYear()} Vesta · Montréal</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

function ServiceIcon({ kind }) {
  const t = SERVICE_LIST.find(s => s.key === kind)
  return t ? <t.icon size={14} strokeWidth={1.75}/> : null
}
