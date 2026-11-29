// Catalogue des services Vesta — source unique pour les prix, options et créneaux.
// Les réservations stockent `serviceType` ('residential' | 'restaurant').
// Les anciennes réservations sans `serviceType` sont traitées comme résidentielles.

import { House, UtensilsCrossed, Flame, Refrigerator, AppWindow, PawPrint, Zap, Wind, ChefHat, Droplets, Store, ShowerHead, Snowflake } from 'lucide-react'

const TIME_RANGE = (from, to) => {
  const out = []
  for (let h = from; h <= to; h++) out.push(`${String(h % 24).padStart(2, '0')}:00`)
  return out
}

export const SERVICE_TYPES = {
  residential: {
    key: 'residential',
    label: 'Résidentiel',
    short: 'Résidentiel',
    icon: House,
    tagline: 'Condos, appartements et maisons',
    sizeLabel: 'Taille du logement',
    sizes: [
      { label: 'Studio', price: 109, hours: 1.5 },
      { label: '3½', price: 129, hours: 2 },
      { label: '4½', price: 149, hours: 2.5 },
      { label: '5½', price: 189, hours: 3 },
    ],
    extras: [
      { key: 'oven', label: 'Four', icon: Flame, price: 20 },
      { key: 'fridge', label: 'Frigo', icon: Refrigerator, price: 15 },
      { key: 'windows', label: 'Fenêtres', icon: AppWindow, price: 25 },
      { key: 'petHair', label: "Poils d'animaux", icon: PawPrint, price: 10 },
      { key: 'sameDay', label: 'Même jour', icon: Zap, price: 25 },
    ],
    includes: ['Cuisine : comptoirs, électroménagers en surface, évier', 'Salle de bain désinfectée', 'Planchers aspirés et lavés', 'Poussière sur les surfaces accessibles'],
    timeSlots: TIME_RANGE(8, 17),
    defaultTime: '10:00',
    addressPlaceholder: '400 rue des Seigneurs',
  },
  restaurant: {
    key: 'restaurant',
    label: 'Restaurant',
    short: 'Resto',
    icon: UtensilsCrossed,
    tagline: 'Salle, cuisine et toilettes, après la fermeture',
    sizeLabel: 'Taille du restaurant',
    sizes: [
      { label: 'Petit', detail: "jusqu'à 40 places", price: 199, hours: 3 },
      { label: 'Moyen', detail: '40 à 80 places', price: 289, hours: 4.5 },
      { label: 'Grand', detail: '80 à 150 places', price: 389, hours: 6 },
    ],
    extras: [
      { key: 'hoodFilters', label: 'Filtres de hotte', icon: Wind, price: 45 },
      { key: 'kitchenEquipment', label: 'Équipements cuisine', icon: ChefHat, price: 60 },
      { key: 'floorScrub', label: 'Récurage plancher cuisine', icon: Droplets, price: 50 },
      { key: 'storefront', label: 'Vitrines', icon: Store, price: 40 },
      { key: 'restroomsDeep', label: 'Toilettes en profondeur', icon: ShowerHead, price: 35 },
      { key: 'walkIn', label: 'Chambre froide', icon: Snowflake, price: 40 },
    ],
    includes: ['Salle : tables, chaises, banquettes, planchers', 'Cuisine : surfaces, éviers, extérieur des équipements', 'Toilettes clients et personnel désinfectées', 'Poubelles vidées et bacs rincés'],
    // Après la fermeture, tôt le matin, ou entre deux services
    timeSlots: ['05:00', '06:00', '07:00', '14:00', '15:00', '21:00', '22:00', '23:00'],
    defaultTime: '22:00',
    addressPlaceholder: '1234 rue Notre-Dame Ouest',
    requiresBusinessName: true,
  },
}

export const SERVICE_LIST = Object.values(SERVICE_TYPES)

export const RECURRENCES = [
  { key: 'once', label: 'Une seule fois', discount: 0 },
  { key: 'weekly', label: 'Toutes les semaines', discount: 10 },
  { key: 'biweekly', label: 'Toutes les 2 semaines', discount: 7 },
  { key: 'monthly', label: '1x par mois', discount: 5 },
]

export function getServiceType(booking) {
  return SERVICE_TYPES[booking?.serviceType] || SERVICE_TYPES.residential
}

export function getEstimatedHours(booking) {
  const type = getServiceType(booking)
  return type.sizes.find(s => s.label === booking?.size)?.hours ?? 2
}

export function getExtraLabels(booking) {
  const type = getServiceType(booking)
  return (booking?.extras || []).map(k => type.extras.find(e => e.key === k)?.label || k)
}
