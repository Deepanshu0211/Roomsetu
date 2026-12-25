"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import {
  clearStorageKey,
  encryptedLocalStorage,
  maskPhoneNumber,
} from "./secure-storage"

export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000 // 24 hours
export const SESSION_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
export const SESSION_WARNING_WINDOW_MS = 5 * 60 * 1000 // 5 minutes before expiration
export const LEGACY_USERS_STORAGE_KEY = "roomsetu_users"

export interface User {
  id: string
  name: string
  /** Masked phone number for display only; plaintext phone is never persisted. */
  phone: string
  phoneHash?: string
  email?: string
  city: string
  createdAt: string
  isVerified: boolean
  userType: "landlord" | "student"
  college?: string
  course?: string
}

interface AuthStore {
  user: User | null
  isAuthenticated: boolean
  expiresAt: number | null
  lastActivityAt: number | null
  rememberMe: boolean
  demoOtp: string | null
  otpExpiresAt: number | null
  login: (phone: string, otp: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>
  register: (data: {
    name: string
    phone: string
    otp?: string
    email?: string
    city: string
    userType: "landlord" | "student"
    college?: string
    course?: string
    rememberMe?: boolean
  }) => Promise<{
    success: boolean
    error?: string
  }>
  logout: () => void
  sendOtp: (phone: string) => Promise<{ success: boolean; error?: string; demoOtp?: string; expiresAt?: number }>
  verifyOtp: (phone: string, otp: string) => Promise<boolean>
  verifyOtpDetailed: (
    phone: string,
    otp: string,
    options?: {
      mode?: "login" | "register"
      rememberMe?: boolean
      userType?: "student" | "landlord"
      name?: string
      email?: string
      city?: string
      college?: string
      course?: string
    },
  ) => Promise<{ success: boolean; error?: string; expiresAt?: number; user?: User }>
  hydrateFromServerSession: () => Promise<boolean>
  updateProfile: (data: Partial<User>) => void
  setRememberMe: (value: boolean) => void
  touchActivity: () => void
  refreshSession: () => Promise<boolean>
  checkSession: () => boolean
}

function sanitizeUserForPersistence(user: User | null): User | null {
  if (!user) return null
  return {
    ...user,
    phone: user.phone && user.phone.includes("•") ? user.phone : maskPhoneNumber(user.phone || ""),
  }
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      expiresAt: null,
      lastActivityAt: null,
      rememberMe: false,
      demoOtp: null,
      otpExpiresAt: null,

      setRememberMe: (value: boolean) => set({ rememberMe: value }),

      sendOtp: async (phone: string) => {
        try {
          const res = await fetch("/api/auth/otp/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone }),
          })
          const data = (await res.json()) as {
            success?: boolean
            error?: string
            demoOtp?: string
            expiresAt?: number
          }
          if (!res.ok || !data.success) {
            return { success: false, error: data.error || "Could not send OTP. Please try again." }
          }
          set({
            demoOtp: data.demoOtp ?? null,
            otpExpiresAt: data.expiresAt ?? null,
          })
          return {
            success: true,
            demoOtp: data.demoOtp,
            expiresAt: data.expiresAt,
          }
        } catch {
          return { success: false, error: "Network error while sending OTP. Please try again." }
        }
      },

      verifyOtpDetailed: async (phone: string, otp: string, options) => {
        try {
          const res = await fetch("/api/auth/otp/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              phone,
              otp,
              mode: options?.mode ?? "login",
              rememberMe: options?.rememberMe ?? get().rememberMe,
              userType: options?.userType,
              name: options?.name,
              email: options?.email,
              city: options?.city,
              college: options?.college,
              course: options?.course,
            }),
          })
          const data = (await res.json()) as {
            success?: boolean
            error?: string
            expiresAt?: number
            user?: User & { maskedPhone?: string }
          }
          if (!res.ok || !data.success) {
            return { success: false, error: data.error || "Invalid or expired OTP." }
          }
          set({ demoOtp: null, otpExpiresAt: null })
          const serverUser = data.user
            ? sanitizeUserForPersistence({
                ...data.user,
                phone: data.user.maskedPhone || data.user.phone || maskPhoneNumber(phone),
              })
            : undefined
          return {
            success: true,
            expiresAt: data.expiresAt,
            user: serverUser ?? undefined,
          }
        } catch {
          return { success: false, error: "Network error while verifying OTP." }
        }
      },

      verifyOtp: async (phone: string, otp: string) => {
        const result = await get().verifyOtpDetailed(phone, otp)
        return result.success
      },

      login: async (phone: string, otp: string, rememberMe?: boolean) => {
        const shouldRemember = rememberMe ?? get().rememberMe
        // Server verifies OTP AND confirms account exists before issuing any session cookie.
        const verified = await get().verifyOtpDetailed(phone, otp, {
          mode: "login",
          rememberMe: shouldRemember,
        })

        if (!verified.success || !verified.user) {
          return { success: false, error: verified.error || "Invalid or expired OTP." }
        }

        const now = Date.now()
        const expiresAt = verified.expiresAt ?? now + (shouldRemember ? SESSION_REMEMBER_MS : SESSION_DURATION_MS)
        set({
          user: verified.user,
          isAuthenticated: true,
          expiresAt,
          lastActivityAt: now,
          rememberMe: shouldRemember,
          demoOtp: null,
          otpExpiresAt: null,
        })
        return { success: true }
      },

      register: async (data) => {
        const shouldRemember = data.rememberMe ?? get().rememberMe
        if (!data.otp) {
          return { success: false, error: "OTP verification is required to register." }
        }
        const verified = await get().verifyOtpDetailed(data.phone, data.otp, {
          mode: "register",
          rememberMe: shouldRemember,
          name: data.name,
          email: data.email,
          city: data.city,
          userType: data.userType,
          college: data.college,
          course: data.course,
        })

        if (!verified.success || !verified.user) {
          return { success: false, error: verified.error || "Registration failed." }
        }

        const now = Date.now()
        const expiresAt = verified.expiresAt ?? now + (shouldRemember ? SESSION_REMEMBER_MS : SESSION_DURATION_MS)
        set({
          user: verified.user,
          isAuthenticated: true,
          expiresAt,
          lastActivityAt: now,
          rememberMe: shouldRemember,
          demoOtp: null,
          otpExpiresAt: null,
        })
        return { success: true }
      },

      hydrateFromServerSession: async () => {
        if (typeof window === "undefined") return false
        try {
          const res = await fetch("/api/auth/session")
          if (!res.ok) return false
          const data = (await res.json()) as {
            authenticated?: boolean
            expiresAt?: number
            rememberMe?: boolean
            user?: Omit<Partial<User>, "userType"> & { userType?: string }
          }
          if (!data.authenticated || !data.user || data.user.userType === "admin") {
            return false
          }
          const safeUser = sanitizeUserForPersistence({
            id: data.user.id || "",
            name: data.user.name || "RoomSetu User",
            phone: data.user.phone || "",
            phoneHash: data.user.phoneHash,
            email: data.user.email,
            city: data.user.city || "",
            createdAt: data.user.createdAt || new Date().toISOString(),
            isVerified: Boolean(data.user.isVerified),
            userType: data.user.userType === "landlord" ? "landlord" : "student",
            college: data.user.college,
            course: data.user.course,
          })
          set({
            user: safeUser,
            isAuthenticated: true,
            expiresAt: data.expiresAt ?? Date.now() + SESSION_DURATION_MS,
            lastActivityAt: Date.now(),
            rememberMe: Boolean(data.rememberMe),
          })
          return true
        } catch {
          return false
        }
      },

      logout: () => {
        if (typeof window !== "undefined") {
          void fetch("/api/auth/logout", { method: "POST" }).catch(() => {})
          window.localStorage.removeItem(LEGACY_USERS_STORAGE_KEY)
        }
        clearStorageKey()
        set({
          user: null,
          isAuthenticated: false,
          expiresAt: null,
          lastActivityAt: null,
          rememberMe: false,
          demoOtp: null,
          otpExpiresAt: null,
        })
      },

      updateProfile: (data) => {
        const currentUser = get().user
        if (!currentUser) return

        const updatedUser = sanitizeUserForPersistence({
          ...currentUser,
          ...data,
          phone: data.phone ? maskPhoneNumber(data.phone) : currentUser.phone,
        })
        if (!updatedUser) return
        set({ user: updatedUser, lastActivityAt: Date.now() })
      },

      touchActivity: () => {
        if (get().isAuthenticated) {
          set({ lastActivityAt: Date.now() })
        }
      },

      refreshSession: async () => {
        try {
          const res = await fetch("/api/auth/refresh", { method: "POST" })
          if (!res.ok) {
            get().logout()
            return false
          }
          const data = (await res.json()) as { expiresAt?: number }
          set({
            expiresAt: data.expiresAt ?? Date.now() + SESSION_DURATION_MS,
            lastActivityAt: Date.now(),
          })
          return true
        } catch {
          return false
        }
      },

      checkSession: () => {
        const { isAuthenticated, expiresAt, lastActivityAt, rememberMe } = get()
        if (!isAuthenticated) return false
        const now = Date.now()
        if (!expiresAt || now > expiresAt) {
          get().logout()
          return false
        }
        const maxInactivity = rememberMe ? SESSION_REMEMBER_MS : SESSION_DURATION_MS
        if (lastActivityAt && now - lastActivityAt > maxInactivity) {
          get().logout()
          return false
        }
        return true
      },
    }),
    {
      name: "roomsetu-auth",
      version: 3,
      storage: createJSONStorage(() => encryptedLocalStorage),
      partialize: (state) => ({
        user: sanitizeUserForPersistence(state.user),
        isAuthenticated: state.isAuthenticated,
        expiresAt: state.expiresAt,
        lastActivityAt: state.lastActivityAt,
        rememberMe: state.rememberMe,
      }),
      migrate: (_persistedState, version) => {
        if (version < 3) {
          return {
            user: null,
            isAuthenticated: false,
            expiresAt: null,
            lastActivityAt: null,
            rememberMe: false,
          }
        }
        return _persistedState as AuthStore
      },
    },
  ),
)
