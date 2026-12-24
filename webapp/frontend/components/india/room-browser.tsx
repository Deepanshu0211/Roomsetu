'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, Filter, MapPin, Search, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { indianStates, suggestedCities } from '@shared/india/locations'
import type { Room } from '@shared/india/types'
import { RoomCard } from './room-card'

const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground'
export function RoomBrowser({ preview = false, initialCity = '' }: { preview?: boolean; initialCity?: string }) {
  const [state, setState] = useState('')
  const [city, setCity] = useState(initialCity)
  const [area, setArea] = useState('')
  const [maxRent, setMaxRent] = useState('')
  const [type, setType] = useState('')
  const [query, setQuery] = useState(() => initialCity ? new URLSearchParams({ city: initialCity }).toString() : '')
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [moreLoading, setMoreLoading] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError('')
    fetch('/api/rooms?' + query, { signal: controller.signal })
      .then(async res => {
        if (res.status === 401) throw new Error('AUTH_REQUIRED')
        if (!res.ok) throw new Error('Could not load rooms.')
        const data: { rooms: Room[] } = await res.json()
        setRooms(preview ? data.rooms.slice(0, 3) : data.rooms)
        setHasMore(!preview && data.rooms.length === 100)
      }).catch(e => {
        if (e.name !== 'AbortError') {
          setError(e.message === 'AUTH_REQUIRED' ? 'Please sign in to browse live rooms.' : 'Could not load rooms. Please try again.')
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [query, preview])
  function search(e: FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries({ state, city: city.trim(), area: area.trim(), maxRent, type })) {
      if (value) params.set(key, value)
    }
    setQuery(params.toString())
  }
  function clear() { setState(''); setCity(''); setArea(''); setMaxRent(''); setType(''); setQuery('') }
  function selectType(value: string) {
    setType(value)
    const params = new URLSearchParams(query)
    if (value) params.set('type', value)
    else params.delete('type')
    setQuery(params.toString())
  }
  async function more() {
    setMoreLoading(true); setError('')
    try {
      const params = new URLSearchParams(query)
      params.set('offset', String(rooms.length))
      const res = await fetch('/api/rooms?' + params)
      if (!res.ok) throw new Error()
      const data: { rooms: Room[] } = await res.json()
      setRooms(r => [...r, ...data.rooms]); setHasMore(data.rooms.length === 100)
    } catch { setError('Could not load more rooms. Please try again.') }
    finally { setMoreLoading(false) }
  }
  return <section id={preview ? 'featured-listings' : undefined} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
    {!preview && <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary"><MapPin className="h-4 w-4" /> Roomsetu India</p>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Browse Rooms</h1>
          <p className="mt-2 text-lg text-muted-foreground">Explore rooms, flats and PGs across India.</p>
        </div>
        <Button asChild size="lg" className="rounded-2xl font-bold shadow-lg shadow-primary/25"><Link href="/rooms/new">List a room</Link></Button>
      </div>
      <div className="mb-5 flex flex-wrap gap-2" aria-label="Property types">
        {[['', 'All'], ['room', 'Rooms'], ['flat', 'Flats'], ['pg', 'PGs'], ['hostel', 'Hostels']].map(([value, label]) =>
          <button key={label} type="button" aria-pressed={type === value} onClick={() => selectType(value)}
            className={`rounded-2xl border border-border px-4 py-3 font-bold ${type === value ? 'bg-primary text-primary-foreground' : 'bg-card'}`}>{label}</button>)}
      </div>
      <form onSubmit={search} className="mb-8 grid gap-4 rounded-3xl border-2 border-border bg-card p-5 shadow-sm sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><Filter className="h-5 w-5" /></span>
          <div><h2 className="font-bold">Filters</h2><p className="text-xs text-muted-foreground">Choose your location and budget</p></div>
        </div>
        <label className="space-y-1 text-sm font-semibold">State or UT
          <select className={field} value={state} onChange={e => setState(e.target.value)}>
            <option value="">All states</option>
            {indianStates.map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold">City
          <input className={field} value={city} onChange={e => setCity(e.target.value)} list="india-cities" placeholder="Any city" />
          <datalist id="india-cities">{suggestedCities.map(c => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="space-y-1 text-sm font-semibold">Area
          <input className={field} value={area} onChange={e => setArea(e.target.value)} placeholder="Any area" />
        </label>
        <label className="space-y-1 text-sm font-semibold">Max rent (₹)
          <input className={field} type="number" min="1" value={maxRent} onChange={e => setMaxRent(e.target.value)} placeholder="Any budget" />
        </label>
        <div className="flex gap-3 sm:col-span-2 lg:col-span-4">
          <Button size="lg" className="rounded-xl font-bold"><Search /> Search rooms</Button>
          <Button type="button" variant="outline" size="lg" onClick={clear} className="rounded-xl">Clear</Button>
        </div>
      </form>
    </>}
    {preview && <div className="mb-6 flex items-center justify-between gap-4">
      <div><p className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary"><Sparkles className="h-5 w-5" /> Featured</p>
        <h2 className="text-4xl font-black tracking-tight sm:text-5xl">Explore rooms across India</h2>
        <p className="mt-2 text-lg text-muted-foreground">Discover rooms, flats and PGs from across the country.</p></div>
      <Button asChild variant="outline" size="lg" className="rounded-full border-2 font-bold"><Link href="/rooms">View all <ArrowRight /></Link></Button>
    </div>}
    {loading ? <p>Loading rooms…</p> : error ? <p role="alert">{error}</p> : rooms.length ? <>
      {!preview && <p className="mb-4 text-sm text-muted-foreground">{rooms.length} results</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{rooms.map(r => <RoomCard key={r.id} room={r} />)}</div>
      {hasMore && <button onClick={more} disabled={moreLoading} className="mt-6 rounded-xl border border-border px-5 py-3 font-bold">
        {moreLoading ? 'Loading…' : 'Load more rooms'}
      </button>}
    </> : <div className="rounded-3xl border border-border p-8">
      <h2 className="text-xl font-bold">No rooms found</h2>
      <p className="mt-2 text-muted-foreground">Try a different city or area, or list the first room here.</p>
      <Link href="/rooms/new" className="mt-4 inline-block font-bold text-primary">List a room →</Link>
    </div>}
  </section>
}

