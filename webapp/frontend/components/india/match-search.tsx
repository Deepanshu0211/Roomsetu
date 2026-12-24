'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, Heart, MapPin, Sparkles } from 'lucide-react'
import { indianStates, suggestedCities } from '@shared/india/locations'
import { vibeQuestions } from '@shared/india/quiz'
import type { IndianState } from '@shared/india/locations'
import type { Room } from '@shared/india/types'
import type { Answers, Gender, Preference } from '@shared/matching/types'
import type { MatchScore } from '@shared/matching/score'
import { getSafeImageUrl } from '@shared/security/url'

type Search = {
  state: IndianState; city: string; area: string; minRent: number; maxRent: number; date: string
  gender: Gender; preference: Preference; answers: Answers
}
type Result = { room: Room; result: Extract<MatchScore, { eligible: true }> }
const initial = (): Search => ({
  state: 'Uttar Pradesh', city: 'Kanpur', area: '', minRent: 3000, maxRent: 12000,
  date: new Date().toISOString().slice(0, 10), gender: 'other', preference: 'any', answers: {},
})
const field = 'mt-2 block w-full rounded-xl border-2 border-border bg-background px-4 py-3 outline-none focus:border-primary'
const primary = 'rounded-2xl bg-primary px-5 py-3 font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:opacity-90'
const secondary = 'rounded-2xl border-2 border-border px-5 py-3 font-semibold transition hover:border-primary/40'

export function MatchSearch() {
  const [search, setSearch] = useState<Search>(initial)
  const [step, setStep] = useState(-1)
  const [ready, setReady] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const [decisions, setDecisions] = useState<{ id: string; like: boolean }[]>([])
  const [showSaved, setShowSaved] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const touch = useRef<number | null>(null)
  useEffect(() => {
    try {
      const raw = localStorage.getItem('roomsetu-india-search')
      if (raw) {
        const saved = JSON.parse(raw)
        if (saved.search) setSearch(saved.search)
        if (Array.isArray(saved.decisions)) setDecisions(saved.decisions)
        if (typeof saved.step === 'number') setStep(Math.min(saved.step, vibeQuestions.length - 1))
      }
    } catch { /* A fresh search works if local storage is unavailable. */ }
    setReady(true)
  }, [])
  useEffect(() => {
    if (ready) {
      try { localStorage.setItem('roomsetu-india-search', JSON.stringify({ search, step, decisions })) } catch {}
    }
  }, [search, step, decisions, ready])
  function set<K extends keyof Search>(key: K, value: Search[K]) { setSearch(s => ({ ...s, [key]: value })) }
  async function run() {
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/matches', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(search) })
      if (res.status === 401) { setError('Please sign in to find vibe matches.'); return }
      if (!res.ok) throw new Error()
      setResults((await res.json()).results); setStep(vibeQuestions.length); setShowSaved(false)
    } catch { setError('Check your preferences and try again.') }
    finally { setBusy(false) }
  }
  function answer(value?: string | number) {
    const key = vibeQuestions[step].key, answers = { ...search.answers }
    if (value === undefined) delete answers[key]
    else answers[key] = { value, dealbreaker: answers[key]?.dealbreaker || false }
    set('answers', answers)
  }
  function next(skip = false) {
    if (skip) answer()
    if (step === vibeQuestions.length - 1) {
      // Wait for a skipped answer to be reflected before sending the search.
      if (skip) {
        const answers = { ...search.answers }; delete answers[vibeQuestions[step].key]
        set('answers', answers)
        void runWith({ ...search, answers })
      } else void run()
    } else setStep(step + 1)
  }
  async function runWith(value: Search) {
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/matches', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) })
      if (res.status === 401) { setError('Please sign in to find vibe matches.'); return }
      if (!res.ok) throw new Error()
      setResults((await res.json()).results); setStep(vibeQuestions.length); setShowSaved(false)
    } catch { setError('Check your preferences and try again.') }
    finally { setBusy(false) }
  }
  const q = vibeQuestions[step]
  const current = results.find(r => !decisions.some(d => d.id === r.room.id))
  const saved = results.filter(r => decisions.some(d => d.id === r.room.id && d.like))
  function decide(like: boolean) {
    if (current) setDecisions(d => [...d, { id: current.room.id, like }])
  }
  if (!ready) return <p className="p-8">Loading preferences…</p>
  return <section className="mx-auto max-w-3xl space-y-5 px-4 py-12">
    <Link href="/rooms" className="inline-flex items-center gap-2 font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Browse all rooms</Link>
    <div className="flex items-center gap-4">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Heart className="h-7 w-7" /></span>
      <div><p className="text-sm font-bold uppercase tracking-wider text-primary">Vibe matching</p>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Find your vibe</h1></div>
    </div>
    {step === -1 ? <form onSubmit={(e: FormEvent) => { e.preventDefault(); setStep(0) }} className="space-y-4 rounded-3xl border-2 border-border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><MapPin className="h-5 w-5" /></span>
        <h2 className="text-xl font-bold">Location & budget</h2></div>
      <p className="text-muted-foreground">Set your location and budget, then answer a few optional lifestyle questions.</p>
      <label>State or UT<select className={field} value={search.state} onChange={e => set('state', e.target.value as IndianState)}>{indianStates.map(v => <option key={v}>{v}</option>)}</select></label>
      <label>City<input className={field} required minLength={2} value={search.city} list="match-cities" onChange={e => set('city', e.target.value)} />
        <datalist id="match-cities">{suggestedCities.map(v => <option key={v} value={v} />)}</datalist></label>
      <label>Area (optional)<input className={field} value={search.area} onChange={e => set('area', e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label>Minimum rent ₹<input className={field} type="number" min={0} required value={search.minRent} onChange={e => set('minRent', Number(e.target.value))} /></label>
        <label>Maximum rent ₹<input className={field} type="number" min={1} required value={search.maxRent} onChange={e => set('maxRent', Number(e.target.value))} /></label>
      </div>
      <label>Move-in date<input className={field} type="date" required value={search.date} onChange={e => set('date', e.target.value)} /></label>
      <label>Your gender<select className={field} value={search.gender} onChange={e => set('gender', e.target.value as Gender)}>
        <option value="other">Prefer not to say</option><option value="woman">Woman</option><option value="man">Man</option><option value="non_binary">Non-binary</option>
      </select></label>
      <label>Host gender preference<select className={field} value={search.preference} onChange={e => set('preference', e.target.value as Preference)}>
        <option value="any">Any</option><option value="women">Women</option><option value="men">Men</option><option value="non_binary">Non-binary</option>
      </select></label>
      <button className={primary}>Continue to quiz</button>
    </form> : q ? <div className="space-y-4 rounded-3xl border-2 border-border bg-card p-6 shadow-sm">
      <div className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><Sparkles className="h-5 w-5" /></div>
      <p className="text-sm text-muted-foreground">Question {step + 1} of {vibeQuestions.length}</p>
      <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: (step + 1) / vibeQuestions.length * 100 + '%' }} /></div>
      <h2 className="text-2xl font-bold">{q.title}</h2>
      {q.options.map(([v, label]) => <button key={v} onClick={() => answer(v)}
        className={`block w-full rounded-xl border p-4 text-left font-semibold ${search.answers[q.key]?.value === v ? 'border-primary bg-primary/10' : 'border-border'}`}>{label}</button>)}
      <label className="flex items-center gap-3"><input type="checkbox" disabled={!search.answers[q.key]} checked={search.answers[q.key]?.dealbreaker || false}
        onChange={e => { const a = search.answers[q.key]; if (a) set('answers', { ...search.answers, [q.key]: { ...a, dealbreaker: e.target.checked } }) }} /> Dealbreaker</label>
      <div className="flex flex-wrap gap-2">
        <button className={secondary} onClick={() => setStep(step - 1)}>Back</button>
        <button className={secondary} disabled={busy} onClick={() => next(true)}>Skip</button>
        <button className={primary} disabled={busy} onClick={() => next()}>{busy ? 'Loading…' : 'Continue'}</button>
      </div>
    </div> : <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className={secondary} onClick={() => setStep(-1)}>Edit preferences</button>
        <button className={secondary} onClick={() => setShowSaved(!showSaved)}>{showSaved ? 'Show feed' : 'Saved rooms'}</button>
        <button className={secondary} onClick={() => setDecisions(d => d.slice(0, -1))} disabled={!decisions.length}>Undo</button>
        {!results.length && <button className={primary} onClick={() => void run()}>Find matches</button>}
      </div>
      {showSaved ? <div className="space-y-2">{saved.length ? saved.map(r => <Link key={r.room.id} href={'/rooms/' + r.room.id} className="block rounded-xl border border-border p-4">{r.room.title} · ₹{r.room.rent}</Link>) : <p>No saved rooms in this search.</p>}</div> :
        current ? <article className="overflow-hidden rounded-3xl border border-border bg-card"
          onTouchStart={e => { touch.current = e.touches[0].clientX }}
          onTouchEnd={e => { if (touch.current !== null) { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 75) decide(dx > 0) }; touch.current = null }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={getSafeImageUrl(current.room.photoUrl, '/flat-bedroom.jpg')} alt="" className="h-56 w-full object-cover" />
          <div className="space-y-3 p-5">
            <p className="inline-block rounded-full bg-primary/15 px-3 py-1 font-bold text-primary">{current.result.score === null ? 'No shared vibe answers' : current.result.score + '% match'}</p>
            <h2 className="text-2xl font-bold">{current.room.title} {current.room.demo && <small className="text-sm">· Sample</small>}</h2>
            <p>{current.room.area}, {current.room.city} · ₹{current.room.rent.toLocaleString('en-IN')}/month</p>
            <div className="flex flex-wrap gap-2">{current.result.reasons.map(r => <span key={r} className="rounded-full bg-secondary px-3 py-1 text-sm">{r}</span>)}</div>
            {current.result.headsUp && <p className="text-sm text-muted-foreground">Heads-up · {current.result.headsUp}</p>}
            <Link href={'/rooms/' + current.room.id} className="font-semibold text-primary">View listing →</Link>
            <div className="flex gap-3"><button className={secondary} onClick={() => decide(false)}>Pass</button><button className={primary} onClick={() => decide(true)}>Save</button></div>
          </div>
        </article> : <p>No more matching rooms. Edit your preferences or undo a decision.</p>}
    </div>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
  </section>
}
