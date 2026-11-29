// Formats d'affichage partagés (fr-CA)

export function formatDate(iso, opts = { weekday: 'short', day: 'numeric', month: 'long' }) {
  if (!iso) return '—'
  const d = new Date(`${iso}T12:00:00`)
  if (isNaN(d)) return iso
  return d.toLocaleDateString('fr-CA', opts)
}

export function formatTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':')
  return `${parseInt(h, 10)} h${m && m !== '00' ? ` ${m}` : ''}`
}

export function formatHours(h) {
  return `${String(h).replace('.', ',')} h`
}

export function formatMoney(n) {
  return `${Math.round(n || 0).toLocaleString('fr-CA')} $`
}
