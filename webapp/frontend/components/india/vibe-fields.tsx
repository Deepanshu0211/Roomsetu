'use client'
import { findVibeOptionValue, vibeQuestions } from '@shared/india/quiz'
import type { Answers, Question } from '@shared/matching/types'

export function VibeFields({ answers, onChange }: { answers: Answers; onChange: (answers: Answers) => void }) {
  function set(key: Question, value: string | number | undefined, dealbreaker = false) {
    const next = { ...answers }
    if (value === undefined) delete next[key]
    else next[key] = { value, dealbreaker }
    onChange(next)
  }
  return <div className="space-y-4">
    {vibeQuestions.map(q => <div key={q.key} className="rounded-xl border border-border p-3">
      <label className="block space-y-2 font-semibold">{q.title}
        {q.scaleHint && <span className="block text-xs font-normal text-muted-foreground">{q.scaleHint}</span>}
        <select className="w-full rounded-lg border border-border bg-background p-2" value={answers[q.key]?.value === undefined ? '' : String(answers[q.key]?.value)}
          onChange={e => set(q.key, findVibeOptionValue(q.key, e.target.value), answers[q.key]?.dealbreaker)}>
          <option value="">Skip</option>
          {q.options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
      </label>
      <label className="mt-2 flex items-center gap-2 text-sm">
        <input type="checkbox" disabled={!answers[q.key]} checked={answers[q.key]?.dealbreaker || false}
          onChange={e => {
            const value = answers[q.key]?.value
            if (typeof value === 'string' || typeof value === 'number') set(q.key, value, e.target.checked)
          }} /> Dealbreaker
      </label>
    </div>)}
  </div>
}
