"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { mockUsers } from "./data"
import {
  clearStorageKey,
  decryptString,
  encryptedLocalStorage,
  encryptString,
  hashPhoneNumber,
  maskPhoneNumber,
} from "./secure-storage"

export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000 // 24 hours
export const SESSION_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
export const SESSION_WARNING_WINDOW_MS = 5 * 60 * 1000 // 5 minutes before expiration
export const USERS_STORAGE_KEY = "roomsetu_users_v2"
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

interface StoredUserRecord extends User {
  phoneHash: string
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
    options?: { rememberMe?: boolean; userType?: "student" | "landlord"; name?: string },
  ) => Promise<{ success: boolean; error?: string; expiresAt?: number; phoneHash?: string }>
  updateProfile: (data: Partial<User>) => void
  setRememberMe: (value: boolean) => void
  touchActivity: () => void
  refreshSession: () => Promise<boolean>
  checkSession: () => boolean
}

async function readStoredUsers(): Promise<StoredUserRecord[]> {
  if (typeof window === "undefined") return []
  // Drop legacy plaintext user directory if present.
  window.localStorage.removeItem(LEGACY_USERS_STORAGE_KEY)
  const raw = window.localStorage.getItem(USERS_STORAGE_KEY)
  if (!raw) return []
  const decrypted = await decryptString(raw)
  if (!decrypted) {
    window.localStorage.removeItem(USERS_STORAGE_KEY)
    return []
  }
  try {
    const parsed = JSON.parse(decrypted)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function writeStoredUsers(users: StoredUserRecord[]): Promise<void> {
  if (typeof window === "undefined") return
  const sanitized = users.map((u) => ({
    ...u,
    // Ensure plaintext phone numbers are never stored.
    phone: u.phone.includes("•") ? u.phone : maskPhoneNumber(u.phone),
  }))
  const encrypted = await encryptString(JSON.stringify(sanitized))
  if (encrypted) {
    window.localStorage.setItem(USERS_STORAGE_KEY, encrypted)
  }
}

function sanitizeUserForPersistence(user: User | null): User | null {
  if (!user) return null
  return {
    ...user,
    phone: user.phone.includes("•") ? user.phone : maskPhoneNumber(user.phone),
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
              rememberMe: options?.rememberMe ?? get().rememberMe,
              userType: options?.userType,
              name: options?.name,
            }),
          })
          const data = (await res.json()) as {
            success?: boolean
            error?: string
            expiresAt?: number
            user?: { phoneHash?: string }
          }
          if (!res.ok || !data.success) {
            return { success: false, error: data.error || "Invalid or expired OTP." }
          }
          set({ demoOtp: null, otpExpiresAt: null })
          return {
            success: true,
            expiresAt: data.expiresAt,
            phoneHash: data.user?.phoneHash,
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
        const phoneHash = await hashPhoneNumber(phone)
        const users = await readStoredUsers()
        const existingUser = users.find((u) => u.phoneHash === phoneHash)
        let matchedMock: (typeof mockUsers)[number] | undefined
        for (const candidate of mockUsers) {
          if ((await hashPhoneNumber(candidate.phone)) === phoneHash) {
            matchedMock = candidate
            break
          }
        }

        const profileForToken = existingUser || matchedMock
        const verified = await get().verifyOtpDetailed(phone, otp, {
          rememberMe: shouldRemember,
          userType: profileForToken?.userType,
          name: profileForToken?.name,
        })

        if (!verified.success) {
          return { success: false, error: verified.error || "Invalid or expired OTP." }
        }

        const now = Date.now()
        const expiresAt = verified.expiresAt ?? now + (shouldRemember ? SESSION_REMEMBER_MS : SESSION_DURATION_MS)
        const masked = maskPhoneNumber(phone)

        if (existingUser) {
          const safeUser = sanitizeUserForPersistence({ ...existingUser, phone: masked, phoneHash })
          set({
            user: safeUser,
            isAuthenticated: true,
            expiresAt,
            lastActivityAt: now,
            rememberMe: shouldRemember,
            demoOtp: null,
            otpExpiresAt: null,
          })
          return { success: true }
        }

        if (matchedMock) {
          const newUser: StoredUserRecord = {
            id: Date.now().toString(),
            name: matchedMock.name,
            phone: masked,
            phoneHash,
            city: matchedMock.city,
            createdAt: new Date().toISOString(),
            isVerified: true,
            userType: matchedMock.userType,
            college: matchedMock.college,
            course: matchedMock.course,
          }
          await writeStoredUsers([...users, newUser])
          set({
            user: sanitizeUserForPersistence(newUser),
            isAuthenticated: true,
            expiresAt,
            lastActivityAt: now,
            rememberMe: shouldRemember,
            demoOtp: null,
            otpExpiresAt: null,
          })
          return { success: true }
        }

        return { success: false, error: "No account found. Please register first." }
      },

      register: async (data) => {
        const shouldRemember = data.rememberMe ?? get().rememberMe
        const phoneHash = await hashPhoneNumber(data.phone)
        const masked = maskPhoneNumber(data.phone)
        const newUser: StoredUserRecord = {
          id: Date.now().toString(),
          name: data.name,
          phone: masked,
          phoneHash,
          email: data.email,
          city: data.city,
          createdAt: new Date().toISOString(),
          isVerified: true,
          userType: data.userType,
          college: data.college,
          course: data.course,
        }

        const users = await readStoredUsers()
        users.push(newUser)
        await writeStoredUsers(users)

        const now = Date.now()
        const expiresAt = now + (shouldRemember ? SESSION_REMEMBER_MS : SESSION_DURATION_MS)
        set({
          user: sanitizeUserForPersistence(newUser),
          isAuthenticated: true,
          expiresAt,
          lastActivityAt: now,
          rememberMe: shouldRemember,
          demoOtp: null,
          otpExpiresAt: null,
        })
        return { success: true }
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
          // Never store plaintext phone edits.
          phone: data.phone ? maskPhoneNumber(data.phone) : currentUser.phone,
        })
        if (!updatedUser) return
        set({ user: updatedUser, lastActivityAt: Date.now() })

        void readStoredUsers().then(async (users) => {
          const index = users.findIndex((u) => u.id === currentUser.id)
          if (index !== -1) {
            users[index] = {
              ...users[index],
              ...updatedUser,
              phoneHash: users[index].phoneHash,
            }
            await writeStoredUsers(users)
          }
        })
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
      version: 2,
      storage: createJSONStorage(() => encryptedLocalStorage),
      partialize: (state) => ({
        user: sanitizeUserForPersistence(state.user),
        isAuthenticated: state.isAuthenticated,
        expiresAt: state.expiresAt,
        lastActivityAt: state.lastActivityAt,
        rememberMe: state.rememberMe,
      }),
      migrate: (persistedState, version) => {
        if (version < 2) {
          return {
            user: null,
            isAuthenticated: false,
            expiresAt: null,
            lastActivityAt: null,
            rememberMe: false,
          }
        }
        return persistedState as AuthStore
      },
    },
  ),
)
