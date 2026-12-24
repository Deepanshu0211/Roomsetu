"use client"

const KEY_STORAGE_NAME = "roomsetu_storage_key_v1"
const ENVELOPE_PREFIX = "enc:v1:"

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64)
  const buffer = new ArrayBuffer(binary.length)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function maskPhoneNumber(phone: string): string {
  const normalized = phone.replace(/[\s\-()]/g, "")
  if (!normalized) return ""
  if (normalized.length <= 4) return "••••"
  const prefix = normalized.startsWith("+91") ? "+91" : normalized.slice(0, 2)
  const suffix = normalized.slice(-4)
  return `${prefix}${"•".repeat(Math.max(4, normalized.length - prefix.length - 4))}${suffix}`
}

export async function hashPhoneNumber(phone: string): Promise<string> {
  const normalized = phone.replace(/[\s\-()]/g, "")
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(normalized)
    const digest = await crypto.subtle.digest("SHA-256", data)
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  }
  // Minimal non-crypto fallback only for environments without SubtleCrypto.
  let hash = 2166136261
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `fnv_${(hash >>> 0).toString(16).padStart(8, "0")}`
}

async function getCryptoKey(): Promise<CryptoKey | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) return null
  try {
    // Store the ephemeral symmetric key in sessionStorage (cleared when browser tab closes),
    // never alongside the ciphertext in localStorage.
    let rawBase64 = window.sessionStorage.getItem(KEY_STORAGE_NAME)
    let rawBytes: Uint8Array<ArrayBuffer>
    if (rawBase64) {
      rawBytes = base64ToBytes(rawBase64)
    } else {
      const buffer = new ArrayBuffer(32)
      rawBytes = new Uint8Array(buffer)
      window.crypto.getRandomValues(rawBytes)
      rawBase64 = bytesToBase64(rawBytes)
      window.sessionStorage.setItem(KEY_STORAGE_NAME, rawBase64)
    }
    return await window.crypto.subtle.importKey("raw", rawBytes, { name: "AES-GCM" }, false, [
      "encrypt",
      "decrypt",
    ])
  } catch {
    return null
  }
}

export async function encryptString(plaintext: string): Promise<string> {
  const key = await getCryptoKey()
  if (!key) {
    // Return empty string rather than writing sensitive data as plaintext.
    return ""
  }
  const ivBuffer = new ArrayBuffer(12)
  const iv = new Uint8Array(ivBuffer)
  window.crypto.getRandomValues(iv)
  const encoded = new TextEncoder().encode(plaintext)
  const cipherBuffer = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded)
  const cipherBytes = new Uint8Array(cipherBuffer)
  return `${ENVELOPE_PREFIX}${bytesToBase64(iv)}:${bytesToBase64(cipherBytes)}`
}

export async function decryptString(stored: string): Promise<string | null> {
  if (!stored) return null
  if (!stored.startsWith(ENVELOPE_PREFIX)) {
    // Reject legacy plaintext entries cleanly; user will re-authenticate.
    return null
  }
  const key = await getCryptoKey()
  if (!key) return null
  try {
    const rest = stored.slice(ENVELOPE_PREFIX.length)
    const sep = rest.indexOf(":")
    if (sep === -1) return null
    const iv = base64ToBytes(rest.slice(0, sep))
    const cipherBytes = base64ToBytes(rest.slice(sep + 1))
    const plainBuffer = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes)
    return new TextDecoder().decode(plainBuffer)
  } catch {
    return null
  }
}

export const encryptedLocalStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (typeof window === "undefined") return null
    const raw = window.localStorage.getItem(name)
    if (!raw) return null
    const decrypted = await decryptString(raw)
    if (decrypted === null) {
      window.localStorage.removeItem(name)
    }
    return decrypted
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (typeof window === "undefined") return
    const encrypted = await encryptString(value)
    if (encrypted) {
      window.localStorage.setItem(name, encrypted)
    }
  },
  removeItem: async (name: string): Promise<void> => {
    if (typeof window === "undefined") return
    window.localStorage.removeItem(name)
  },
}

export function clearStorageKey() {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(KEY_STORAGE_NAME)
  } catch {
    // Ignore storage cleanup errors in restricted browsing modes.
  }
}
