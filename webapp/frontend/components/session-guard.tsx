"use client"

import { useEffect, useState } from "react"
import { SESSION_WARNING_WINDOW_MS, useAuthStore } from "@/lib/auth-store"
import { Button } from "@/components/ui/button"

export function SessionGuard() {
  const {
    isAuthenticated,
    expiresAt,
    checkSession,
    refreshSession,
    touchActivity,
    hydrateFromServerSession,
    logout,
  } = useAuthStore()
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  // Restore client auth state from HttpOnly session cookie (fixes 30-day "Remember me" across restarts).
  useEffect(() => {
    if (!isAuthenticated) {
      void hydrateFromServerSession()
    }
  }, [isAuthenticated, hydrateFromServerSession])

  useEffect(() => {
    if (!isAuthenticated) {
      setSecondsLeft(null)
      return
    }

    const onActivity = () => touchActivity()
    window.addEventListener("pointerdown", onActivity, { passive: true })
    window.addEventListener("keydown", onActivity, { passive: true })

    const interval = window.setInterval(() => {
      const valid = checkSession()
      if (!valid || !expiresAt) {
        setSecondsLeft(null)
        return
      }
      const remaining = expiresAt - Date.now()
      if (remaining <= SESSION_WARNING_WINDOW_MS && remaining > 0) {
        setSecondsLeft(Math.ceil(remaining / 1000))
      } else {
        setSecondsLeft(null)
      }
    }, 15_000)

    checkSession()

    return () => {
      window.removeEventListener("pointerdown", onActivity)
      window.removeEventListener("keydown", onActivity)
      window.clearInterval(interval)
    }
  }, [isAuthenticated, expiresAt, checkSession, touchActivity])

  if (!isAuthenticated || secondsLeft === null) return null

  return (
    <div
      role="alert"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border-2 border-primary/40 bg-card p-4 shadow-xl"
    >
      <div className="flex-1 text-sm">
        <p className="font-bold text-foreground">Session expiring soon</p>
        <p className="text-muted-foreground">
          You will be signed out in {Math.ceil(secondsLeft / 60)} min.
        </p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => void refreshSession()}>
          Stay signed in
        </Button>
        <Button size="sm" variant="outline" onClick={logout}>
          Sign out
        </Button>
      </div>
    </div>
  )
}
