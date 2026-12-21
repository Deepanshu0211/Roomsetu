import Link from 'next/link'
import { ArrowLeft, Home } from 'lucide-react'
import { RoomForm } from '@/components/india/room-form'
export default function NewRoomPage() {
  return <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
    <Link href="/rooms" className="inline-flex items-center gap-2 font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to rooms</Link>
    <div className="mb-8 mt-5 flex items-center gap-4">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Home className="h-7 w-7" /></span>
      <div><h1 className="text-4xl font-black tracking-tight sm:text-5xl">List a room</h1>
        <p className="mt-2 text-lg text-muted-foreground">Add a vacancy anywhere in India.</p></div>
    </div>
    <RoomForm />
  </div>
}
