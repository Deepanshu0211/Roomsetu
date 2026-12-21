'use client'
import { useRef, useState, type PointerEvent } from 'react'
import type { Roommate } from '@shared/india/types'
import type { MatchScore } from '@shared/matching/score'

type Entry = { profile: Roommate; result: Extract<MatchScore, { eligible: true }> }
type Decision = 'save' | 'pass'

// Swipe decisions stay in this search session.
export function FlatmateDeck({ entries, onEdit }: { entries: Entry[]; onEdit: () => void }) {
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [savedOnly, setSavedOnly] = useState(false)
  const [offset, setOffset] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const current = entries[decisions.length]
  const saved = entries.filter((_, i) => decisions[i] === 'save')
  function decide(value: Decision) {
    setDecisions(previous => previous.length < entries.length ? [...previous, value] : previous)
  }
  function down(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0) return
    start.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<HTMLElement>) {
    if (start.current) setOffset(e.clientX - start.current.x)
  }
  function finish(e: PointerEvent<HTMLElement>, cancel = false) {
    if (!start.current) return
    const dx = e.clientX - start.current.x, dy = e.clientY - start.current.y
    start.current = null; setOffset(0)
    if (!cancel && Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy)) decide(dx > 0 ? 'save' : 'pass')
  }
  const button = 'rounded-2xl border border-border px-4 py-3 font-bold'
  return <section className="space-y-4">
    <h2 className="text-2xl font-black">Compatible flatmates</h2>
    <p className="text-muted-foreground">Swipe right to save or left to pass. Profiles are ranked by your preferences.</p>
    {savedOnly ? <div className="space-y-3">
      {!saved.length && <p>No saved profiles in this search yet.</p>}
      {saved.map(({ profile }) => <article key={profile.id} className="rounded-2xl border border-border bg-card p-4">
        <h3 className="font-bold">{profile.name}, {profile.age}</h3>
        <p>{profile.area}, {profile.city}</p>
      </article>)}
    </div> : current ? <>
      <p className="text-sm text-muted-foreground">Profile {decisions.length + 1} of {entries.length}</p>
      <article className="touch-pan-y select-none overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
        style={{ transform: `translateX(${offset}px) rotate(${offset / 35}deg)`, transition: start.current ? 'none' : 'transform 160ms ease-out' }}
        onPointerDown={down} onPointerMove={move} onPointerUp={e => finish(e)} onPointerCancel={e => finish(e, true)}>
        <div className="relative flex h-36 items-center justify-center bg-primary/15">
          <span className="grid h-20 w-20 place-items-center rounded-full bg-primary text-3xl font-black">{current.profile.name.slice(0, 1).toUpperCase()}</span>
          <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
            {current.result.score === null ? 'No shared vibe answers' : current.result.score + '% match'}
          </span>
        </div>
        <div className="space-y-3 p-5">
          <h3 className="text-2xl font-black">{current.profile.name}, {current.profile.age} {current.profile.demo && <span className="text-sm font-medium">· Sample</span>}</h3>
          <p>{current.profile.area}, {current.profile.city}</p>
          <p className="font-bold">₹{current.profile.minRent.toLocaleString('en-IN')}–₹{current.profile.maxRent.toLocaleString('en-IN')} / month</p>
          <p className="text-muted-foreground">{current.profile.bio}</p>
          <div className="flex flex-wrap gap-2">{current.result.reasons.map(r => <span key={r} className="rounded-full bg-secondary px-3 py-1 text-sm">{r}</span>)}</div>
          {current.result.headsUp && <p className="text-sm text-muted-foreground">Heads-up · {current.result.headsUp}</p>}
        </div>
      </article>
      <div className="grid grid-cols-2 gap-3">
        <button className={button} onClick={() => decide('pass')}>Pass</button>
        <button className="rounded-2xl bg-primary px-4 py-3 font-bold text-primary-foreground" onClick={() => decide('save')}>Save</button>
      </div>
    </> : <p>{entries.length ? 'You have seen every profile in this search.' : 'No profiles match these preferences yet.'}</p>}
    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={() => setSavedOnly(!savedOnly)}>{savedOnly ? 'Back to swiping' : `Saved profiles (${saved.length})`}</button>
      {!savedOnly && <button className={button} disabled={!decisions.length} onClick={() => setDecisions(v => v.slice(0, -1))}>Undo</button>}
      <button className={button} onClick={onEdit}>Edit preferences</button>
    </div>
  </section>
}
