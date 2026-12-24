'use client'
import { useState, type FormEvent } from 'react'
export function FlagForm({ id }: { id: string }) {
  const [reason, setReason] = useState('')
  const [status, setStatus] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      const res = await fetch(`/api/rooms/${id}/flag`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) })
      if (res.status === 401) { setStatus('Please sign in to report a listing.'); return }
      if (!res.ok) throw new Error()
      setReason(''); setStatus('Report saved for review.')
    } catch { setStatus('Could not save the report. Try again.') }
  }
  return <details className="rounded-2xl border border-border p-4">
    <summary className="cursor-pointer font-semibold">Report this listing</summary>
    <form onSubmit={submit} className="mt-3 space-y-3">
      <textarea required minLength={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)}
        className="w-full rounded-xl border border-border bg-background p-3" placeholder="What is the issue?" />
      <button className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">Submit report</button>
      {status && <p role="status">{status}</p>}
    </form>
  </details>
}
