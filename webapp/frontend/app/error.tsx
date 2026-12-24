"use client"

import { Button } from "@/components/ui/button"

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div
      role="alert"
      className="mx-auto my-20 flex max-w-lg flex-col items-center justify-center rounded-3xl border-2 border-border bg-card p-8 text-center shadow-sm"
    >
      <h2 className="text-2xl font-black text-foreground">Something went wrong</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        An unexpected error occurred while loading this page. Your session is safe—try refreshing below.
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" onClick={() => window.location.assign("/")}>
          Back to home
        </Button>
      </div>
    </div>
  )
}
