import { readFileSync } from 'node:fs'
import { beforeAll, afterAll, beforeEach, describe, it } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, updateDoc, addDoc, collection, serverTimestamp, runTransaction } from 'firebase/firestore'

let env

const parent = {
  clientId: 'client1', workerId: 'worker1', status: 'Completed',
  address: '1 rue Test', postalCode: 'H2X1Y1', size: '2br', extras: [], price: 120,
  date: '2026-12-01', time: '10:00', recurrence: 'weekly', recurrenceDiscount: 10,
  recurrenceActive: true, photosBefore: [], photosAfter: [],
}

const child = (over = {}) => ({
  clientId: 'client1', workerId: null, status: 'Requested',
  address: '1 rue Test', postalCode: 'H2X1Y1', size: '2br', extras: [], price: 120,
  date: '2026-12-08', time: '10:00', recurrence: 'weekly', recurrenceDiscount: 10,
  recurrenceActive: true, parentBookingId: 'p1', photosBefore: [], photosAfter: [],
  createdAt: serverTimestamp(), ...over,
})

const seed = (fn) => env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore()))
const as = (uid) => env.authenticatedContext(uid).firestore()

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-vesta-rules',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  })
})
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await seed(async (db) => {
    await setDoc(doc(db, 'users/client1'), { uid: 'client1', role: 'client' })
    await setDoc(doc(db, 'users/worker1'), { uid: 'worker1', role: 'prestataire', status: 'active' })
    await setDoc(doc(db, 'users/worker2'), { uid: 'worker2', role: 'prestataire', status: 'active' })
    await setDoc(doc(db, 'bookings/p1'), parent)
  })
})

describe('next recurring occurrence', () => {
  it('assigned prestataire can create child of completed parent', async () => {
    await assertSucceeds(setDoc(doc(as('worker1'), 'bookings/p1_next'), child()))
  })

  it('works through the app transaction (get-then-set)', async () => {
    const db = as('worker1')
    const ref = doc(db, 'bookings/p1_next')
    await assertSucceeds(runTransaction(db, async (tx) => {
      if ((await tx.get(ref)).exists()) return
      tx.set(ref, child())
    }))
    await assertSucceeds(getDoc(ref))
  })

  it('other prestataire cannot', async () => {
    await assertFails(setDoc(doc(as('worker2'), 'bookings/p1_next'), child()))
  })

  it('client role cannot use the prestataire path for another client', async () => {
    await assertFails(setDoc(doc(as('client1'), 'bookings/p1_next'), child({ clientId: 'client2' })))
  })

  it('denied when parent not Completed', async () => {
    await seed((db) => updateDoc(doc(db, 'bookings/p1'), { status: 'InProgress' }))
    await assertFails(setDoc(doc(as('worker1'), 'bookings/p1_next'), child()))
  })

  it('denied when recurrence stopped', async () => {
    await seed((db) => updateDoc(doc(db, 'bookings/p1'), { recurrenceActive: false }))
    await assertFails(setDoc(doc(as('worker1'), 'bookings/p1_next'), child()))
  })

  it('denied with random id (addDoc)', async () => {
    await assertFails(addDoc(collection(as('worker1'), 'bookings'), child()))
  })

  it('denied for missing parent', async () => {
    await assertFails(setDoc(doc(as('worker1'), 'bookings/nope_next'), child({ parentBookingId: 'nope' })))
  })

  for (const [name, over] of Object.entries({
    'different clientId': { clientId: 'client2' },
    'pre-assigned worker': { workerId: 'worker1' },
    'non-Requested status': { status: 'Assigned' },
    'changed price': { price: 1 },
    'changed address': { address: 'elsewhere' },
    'date not after parent': { date: '2026-11-01' },
    'extra field': { paid: true },
    'client-supplied createdAt': { createdAt: new Date('2020-01-01') },
  })) {
    it(`denied: ${name}`, async () => {
      await assertFails(setDoc(doc(as('worker1'), 'bookings/p1_next'), child(over)))
    })
  }

  it('client can still create own booking', async () => {
    await assertSucceeds(addDoc(collection(as('client1'), 'bookings'), {
      clientId: 'client1', workerId: null, status: 'Requested', createdAt: serverTimestamp(),
    }))
  })
})
