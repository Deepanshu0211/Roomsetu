'use client'
import { useState, type FormEvent } from 'react'
import { Users } from 'lucide-react'
import { indianStates, suggestedCities } from '@shared/india/locations'
import type { Roommate, RoommateInput } from '@shared/india/types'
import type { MatchScore } from '@shared/matching/score'
import { VibeFields } from './vibe-fields'

type Result = { profile: Roommate; result: Extract<MatchScore, { eligible: true }> }
const field = 'mt-2 block w-full rounded-xl border-2 border-border bg-background px-4 py-3 outline-none focus:border-primary'
const button = 'rounded-2xl bg-primary px-5 py-3 font-bold text-primary-foreground shadow-lg shadow-primary/20'
export function RoommateFinder() {
  const [publish, setPublish] = useState(false)
  const [form, setForm] = useState<RoommateInput>({
    name: '', age: 21, bio: '', state: 'Uttar Pradesh', city: 'Kanpur', area: 'Kalyanpur',
    minRent: 5000, maxRent: 10000, date: new Date().toISOString().slice(0, 10),
    gender: 'other', preference: 'any', answers: {},
  })
  const [results, setResults] = useState<Result[] | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  function set<K extends keyof RoommateInput>(key: K, value: RoommateInput[K]) { setForm(f => ({ ...f, [key]: value })) }
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setStatus('')
    try {
      const res = await fetch(publish ? '/api/roommates' : '/api/roommates/match', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error('Check your details and budget range.')
      if (publish) { setStatus('Your public profile was published.'); setPublish(false); setResults(null) }
      else setResults(data.results)
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Please try again.') }
    finally { setBusy(false) }
  }
  return <section className="mx-auto max-w-3xl space-y-5 px-4 py-12">
    <div className="flex items-center gap-4">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Users className="h-7 w-7" /></span>
      <div><p className="text-sm font-bold uppercase tracking-wider text-primary">Roomsetu India</p>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Find a flatmate</h1></div>
    </div>
    <p className="text-lg text-muted-foreground">Meet people who want to find a flat together in your city.</p>
    <div className="flex gap-3">
      <button className={!publish ? button : 'rounded-xl border border-border px-5 py-3'} onClick={() => { setPublish(false); setStatus('') }}>Search profiles</button>
      <button className={publish ? button : 'rounded-xl border border-border px-5 py-3'} onClick={() => { setPublish(true); setStatus('') }}>Publish profile</button>
    </div>
    <form onSubmit={submit} className="space-y-4 rounded-3xl border-2 border-border bg-card p-6 shadow-sm">
      {publish && <>
        <p className="text-sm text-muted-foreground">Your profile and vibe answers will be public. Use a first name or nickname and leave out contact details.</p>
        <label>Name or nickname<input className={field} required minLength={2} maxLength={50} value={form.name} onChange={e => set('name', e.target.value)} /></label>
        <label>Age<input className={field} type="number" min={18} max={100} required value={form.age} onChange={e => set('age', Number(e.target.value))} /></label>
        <label>Short bio<textarea className={field} required minLength={10} maxLength={500} value={form.bio} onChange={e => set('bio', e.target.value)} /></label>
      </>}
      <label>State or UT<select className={field} value={form.state} onChange={e => set('state', e.target.value as RoommateInput['state'])}>{indianStates.map(v => <option key={v}>{v}</option>)}</select></label>
      <label>City<input className={field} list="flatmate-cities" required minLength={2} value={form.city} onChange={e => set('city', e.target.value)} />
        <datalist id="flatmate-cities">{suggestedCities.map(v => <option key={v} value={v} />)}</datalist></label>
      <label>Preferred area<input className={field} required minLength={2} value={form.area} onChange={e => set('area', e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label>Min budget ₹<input className={field} type="number" min={0} required value={form.minRent} onChange={e => set('minRent', Number(e.target.value))} /></label>
        <label>Max budget ₹<input className={field} type="number" min={1} required value={form.maxRent} onChange={e => set('maxRent', Number(e.target.value))} /></label>
      </div>
      <label>Move-in date<input className={field} type="date" required value={form.date} onChange={e => set('date', e.target.value)} /></label>
      <label>Your gender<select className={field} value={form.gender} onChange={e => set('gender', e.target.value as RoommateInput['gender'])}>
        <option value="other">Prefer not to say</option><option value="woman">Woman</option><option value="man">Man</option><option value="non_binary">Non-binary</option>
      </select></label>
      <label>Flatmate preference<select className={field} value={form.preference} onChange={e => set('preference', e.target.value as RoommateInput['preference'])}>
        <option value="any">Any</option><option value="women">Women</option><option value="men">Men</option><option value="non_binary">Non-binary</option>
      </select></label>
      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer font-bold">Lifestyle answers and dealbreakers</summary>
        <div className="mt-4"><VibeFields answers={form.answers} onChange={v => set('answers', v)} /></div>
      </details>
      <button disabled={busy} className={button}>{busy ? 'Please wait…' : publish ? 'Publish profile' : 'Find flatmates'}</button>
    </form>
    {status && <p role="status">{status}</p>}
    {results && !publish && <div className="space-y-3">
      <h2 className="text-2xl font-bold">Compatible flatmates</h2>
      {!results.length && <p>No profiles match these preferences yet.</p>}
      {results.map(({ profile: p, result: r }) => <article key={p.id} className="space-y-2 rounded-2xl border border-border bg-card p-5">
        <p className="text-sm font-bold text-primary">{r.score === null ? 'No shared vibe answers' : r.score + '% match'} {p.demo && '· Sample'}</p>
        <h3 className="text-xl font-bold">{p.name}, {p.age}</h3>
        <p>{p.area}, {p.city} · ₹{p.minRent.toLocaleString('en-IN')}–₹{p.maxRent.toLocaleString('en-IN')}</p>
        <p className="text-muted-foreground">{p.bio}</p>
        <div className="flex flex-wrap gap-2">{r.reasons.map(c => <span key={c} className="rounded-full bg-secondary px-3 py-1 text-sm">{c}</span>)}</div>
        {r.headsUp && <p className="text-sm">Heads-up · {r.headsUp}</p>}
      </article>)}
    </div>}
  </section>
}
