import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { db, functions } from './firebase'

export interface BookingData {
  fullName: string
  email: string
  phone: string
  location: string // e.g. 'pretoria'
  locationName: string // e.g. 'Edenvinne, Menlyn Park Shopping Centre (Pretoria)'
  date: string // ISO date string, e.g. '2026-07-25'
  time: string // e.g. '10:30'
}

interface QueueBookingEmailResult {
  queued: boolean
  duplicate: boolean
}

/**
 * Submits a shade-matching booking and asks the server callable to queue the
 * acknowledgment email. Clients cannot write to /mail directly.
 */
export async function submitBookingAndEmail(booking: BookingData): Promise<{
  bookingId: string
  queued: boolean
  duplicate: boolean
}> {
  // ─── 1. Save the booking ───
  const bookingRef = await addDoc(collection(db, 'bookings'), {
    ...booking,
    createdAt: serverTimestamp(),
    status: 'confirmed',
  })

  console.log('[BookingService] ✅ Booking saved:', bookingRef.id)

  // ─── 2. Queue the acknowledgment email server-side ───
  const queueBookingEmail = httpsCallable<{ kind: 'booking'; bookingId: string }, QueueBookingEmailResult>(
    functions,
    'queueBookingEmail',
  )
  const { data } = await queueBookingEmail({ kind: 'booking', bookingId: bookingRef.id })

  console.log('[BookingService] ✅ Email queue requested:', data.queued, data.duplicate ? '(duplicate)' : '')

  return {
    bookingId: bookingRef.id,
    queued: data.queued === true,
    duplicate: data.duplicate === true,
  }
}
