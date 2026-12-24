"use client"

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-background p-6 font-sans text-foreground">
        <div
          role="alert"
          className="flex max-w-lg flex-col items-center rounded-3xl border-2 border-border bg-card p-8 text-center shadow-sm"
        >
          <h2 className="text-2xl font-black">RoomSetu encountered an error</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Please try again or reload the page. If the problem persists, return home.
          </p>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold"
            >
              Go home
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
