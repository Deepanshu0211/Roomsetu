import Link from 'next/link'
import { ChevronRight, MapPin, IndianRupee, Sofa, CalendarDays } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Room } from '@shared/india/types'
import { getSafeImageUrl } from '@shared/security/url'

export function RoomCard({ room }: { room: Room }) {
  const imageSrc = getSafeImageUrl(room.photoUrl, '/flat-bedroom.jpg')
  return <Link href={`/rooms/${room.id}`} className="group block">
    <Card className="gap-0 overflow-hidden rounded-2xl border-2 border-transparent bg-card py-0 shadow-sm transition-all duration-300 group-hover:-translate-y-2 group-hover:border-primary/30 group-hover:shadow-xl">
      <div className="relative aspect-[16/10] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc} alt={room.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge className="border border-primary/20 bg-primary/90 font-semibold text-primary-foreground">{room.type.toUpperCase()}</Badge>
          {room.preference !== 'any' && <Badge className="bg-card/90 text-foreground">{room.preference === 'women' ? 'Women' : 'Men'}</Badge>}
          {room.demo && <Badge className="bg-card/90 text-foreground">Sample</Badge>}
        </div>
        <div className="absolute bottom-3 left-3 flex items-center rounded-xl bg-card/95 px-3 py-1.5 shadow-lg backdrop-blur-sm">
          <IndianRupee className="h-4 w-4 text-primary" />
          <span className="text-lg font-black text-foreground">{room.rent.toLocaleString('en-IN')}</span>
          <span className="ml-1 text-xs text-muted-foreground">/mo</span>
        </div>
      </div>
      <CardContent className="space-y-3 p-4">
        <h2 className="line-clamp-1 text-lg font-bold text-foreground">{room.title}</h2>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0 text-primary" />{room.area}, {room.city}
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-secondary-foreground">
          <span className="flex items-center gap-1 rounded-lg bg-secondary px-2 py-1 capitalize"><Sofa className="h-3.5 w-3.5" />{room.furnishing.replace('_', ' ')}</span>
          <span className="flex items-center gap-1 rounded-lg bg-secondary px-2 py-1"><CalendarDays className="h-3.5 w-3.5" />{room.availableFrom}</span>
        </div>
        <div className="flex items-center justify-end text-sm font-semibold text-primary">
          View details <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </div>
      </CardContent>
    </Card>
  </Link>
}
