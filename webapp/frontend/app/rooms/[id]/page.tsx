import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getRoom } from '@backend/india/server'
import { FlagForm } from '@/components/india/flag-form'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const room = getRoom((await params).id)
  if (!room) notFound()
  return <article className="mx-auto max-w-3xl space-y-5 px-4 py-12">
    <Link href="/rooms" className="font-semibold text-primary">← Back to rooms</Link>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={room.photoUrl || '/flat-bedroom.jpg'} alt="Room listing" className="h-72 w-full rounded-3xl object-cover sm:h-96" />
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
