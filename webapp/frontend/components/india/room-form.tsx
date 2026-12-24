'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Home, MapPin, Sparkles, type LucideIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { indianStates, suggestedCities } from '@shared/india/locations'
import type { RoomInput } from '@shared/india/types'
import { VibeFields } from './vibe-fields'

const input = 'block w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground outline-none focus:border-primary'
function FormSection({ title, description, icon: Icon, children }: {
  title: string; description: string; icon: LucideIcon; children: ReactNode
}) {
  return <Card className="gap-0 overflow-hidden rounded-3xl border-2 py-0">
    <CardHeader className="border-b border-border bg-secondary/30 py-5">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
        <div><CardTitle className="font-bold">{title}</CardTitle><CardDescription>{description}</CardDescription></div>
      </div>
    </CardHeader>
    <CardContent className="space-y-4 p-6">{children}</CardContent>
  </Card>
}
export function RoomForm() {
  const router = useRouter()
  const [form, setForm] = useState<RoomInput>({
    title: '', description: '', state: 'Uttar Pradesh', city: 'Kanpur', area: '',
    rent: 0, deposit: 0, type: 'room', furnishing: 'furnished', preference: 'any',
    availableFrom: new Date().toISOString().slice(0, 10), photoUrl: '',
    gender: 'other', answers: {},
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function set<K extends keyof RoomInput>(key: K, value: RoomInput[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const res = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const data = await res.json()
      if (res.status === 401) throw new Error('Please sign in to publish a listing.')
      if (!res.ok) throw new Error(data.error || 'Could not save the listing.')
      router.push('/rooms/' + data.room.id)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save the listing.') }
    finally { setBusy(false) }
  }
  return <form onSubmit={submit} className="space-y-6">
    <FormSection title="Property Details" description="Tell us about your vacancy" icon={Home}>
    <label className="block space-y-2 font-semibold">Listing title
      <input className={input} required minLength={4} maxLength={100} value={form.title} onChange={e => set('title', e.target.value)} placeholder="Furnished room near campus" />
    </label>
    <label className="block space-y-2 font-semibold">Description
      <textarea className={input} required minLength={10} maxLength={2000} rows={4} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Describe the room and shared facilities" />
    </label>
    </FormSection>
    <FormSection title="Location & Pricing" description="Add the address, rent and availability" icon={MapPin}>
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="block space-y-2 font-semibold">State or UT
        <select className={input} value={form.state} onChange={e => set('state', e.target.value as RoomInput['state'])}>
          {indianStates.map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label className="block space-y-2 font-semibold">City
        <input className={input} required minLength={2} maxLength={80} list="form-cities" value={form.city} onChange={e => set('city', e.target.value)} />
        <datalist id="form-cities">{suggestedCities.map(c => <option key={c} value={c} />)}</datalist>
      </label>
      <label className="block space-y-2 font-semibold">Area
        <input className={input} required minLength={2} maxLength={100} value={form.area} onChange={e => set('area', e.target.value)} placeholder="Locality or neighbourhood" />
      </label>
      <label className="block space-y-2 font-semibold">Property type
        <select className={input} value={form.type} onChange={e => set('type', e.target.value as RoomInput['type'])}>
          {(['room', 'flat', 'pg', 'hostel'] as const).map(v => <option key={v} value={v}>{v.toUpperCase()}</option>)}
        </select>
      </label>
      <label className="block space-y-2 font-semibold">Monthly rent (₹)
        <input className={input} type="number" required min={1} max={1000000} value={form.rent || ''} onChange={e => set('rent', Number(e.target.value))} />
      </label>
      <label className="block space-y-2 font-semibold">Deposit (₹)
        <input className={input} type="number" required min={0} max={10000000} value={form.deposit} onChange={e => set('deposit', Number(e.target.value))} />
      </label>
      <label className="block space-y-2 font-semibold">Furnishing
        <select className={input} value={form.furnishing} onChange={e => set('furnishing', e.target.value as RoomInput['furnishing'])}>
          <option value="unfurnished">Unfurnished</option><option value="semi_furnished">Semi-furnished</option><option value="furnished">Furnished</option>
        </select>
      </label>
      <label className="block space-y-2 font-semibold">Roommate preference
        <select className={input} value={form.preference} onChange={e => set('preference', e.target.value as RoomInput['preference'])}>
          <option value="any">Any</option><option value="women">Women</option><option value="men">Men</option>
        </select>
      </label>
      <label className="block space-y-2 font-semibold">Available from
        <input className={input} type="date" required value={form.availableFrom} onChange={e => set('availableFrom', e.target.value)} />
      </label>
    </div>
    </FormSection>
    <FormSection title="Photos & Lifestyle" description="Help future flatmates understand the space" icon={Sparkles}>
    <label className="block space-y-2 font-semibold">Photo URL (optional)
      <input className={input} type="url" value={form.photoUrl} onChange={e => set('photoUrl', e.target.value)} placeholder="https://…" />
    </label>
    <label className="block space-y-2 font-semibold">Host gender (optional)
      <select className={input} value={form.gender} onChange={e => set('gender', e.target.value as RoomInput['gender'])}>
        <option value="other">Prefer not to say</option><option value="woman">Woman</option>
        <option value="man">Man</option><option value="non_binary">Non-binary</option>
      </select>
    </label>
    <details className="rounded-2xl border border-border p-4">
      <summary className="cursor-pointer font-bold">Household vibe and dealbreakers</summary>
      <p className="my-3 text-sm text-muted-foreground">These preferences appear in the public listing data.</p>
      <VibeFields answers={form.answers || {}} onChange={answers => set('answers', answers)} />
    </details>
    <p className="text-sm text-muted-foreground">Listings are public. Leave out phone numbers and other private details.</p>
    </FormSection>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Button disabled={busy} size="lg" className="w-full rounded-2xl font-bold shadow-lg shadow-primary/25">
      {busy ? 'Publishing…' : 'Publish listing'}
    </Button>
  </form>
}
