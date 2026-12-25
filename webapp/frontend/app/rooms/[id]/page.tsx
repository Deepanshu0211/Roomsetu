import Link from 'next/link'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { getRoom } from '@backend/india/server'
import { SESSION_COOKIE_NAME, verifySessionToken } from '@backend/india/auth'
import { getSafeImageUrl } from '@shared/security/url'
import { FlagForm } from '@/components/india/flag-form'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  const session = verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value)
  if (!session) {
    return (
      <section className="mx-auto max-w-xl space-y-4 px-4 py-20 text-center">
        <h1 className="text-3xl font-black">Sign in to view listing details</h1>
        <p className="text-muted-foreground">
          Room details are protected. Sign in to explore full descriptions and report listings.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/login" className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">
            Sign in
          </Link>
          <Link href="/rooms" className="rounded-xl border border-border px-5 py-3 font-semibold">
            Back to rooms
          </Link>
        </div>
      </section>
    )
  }

  const room = getRoom((await params).id)
  if (!room) notFound()
  const safePhoto = getSafeImageUrl(room.photoUrl, '/flat-bedroom.jpg')

  return <article className="mx-auto max-w-3xl space-y-5 px-4 py-12">
    <Link href="/rooms" className="font-semibold text-primary">← Back to rooms</Link>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={safePhoto} alt="Room listing" className="h-72 w-full rounded-3xl object-cover sm:h-96" />
    <div className="flex gap-2 text-sm font-semibold text-primary">
      <span className="rounded-full bg-primary/15 px-3 py-1">{room.type.toUpperCase()}</span>
      {room.demo && <span className="rounded-full bg-secondary px-3 py-1 text-foreground">Sample</span>}
    </div>
    <h1 className="text-4xl font-black">{room.title}</h1>
    <p className="text-muted-foreground">{room.area}, {room.city}, {room.state}</p>
    <p className="text-2xl font-bold text-primary">₹{room.rent.toLocaleString('en-IN')} / month</p>
    <div className="grid grid-cols-2 gap-4 rounded-2xl bg-card p-5">
      <div><p className="text-sm text-muted-foreground">Deposit</p><b>₹{room.deposit.toLocaleString('en-IN')}</b></div>
      <div><p className="text-sm text-muted-foreground">Available from</p><b>{room.availableFrom}</b></div>
      <div><p className="text-sm text-muted-foreground">Furnishing</p><b>{room.furnishing.replace('_', ' ')}</b></div>
      <div><p className="text-sm text-muted-foreground">Preference</p><b>{room.preference}</b></div>
    </div>
    <p className="whitespace-pre-wrap leading-relaxed">{room.description}</p>
    <FlagForm id={room.id} />
  </article>
}
