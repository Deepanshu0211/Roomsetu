'use client'
import { usePathname } from 'next/navigation'
import { Footer } from '@/components/footer'

export function IndiaFooter() {
  const path = usePathname()
  // Legacy prototype pages already render their own footer.
  return path === '/' || path === '/match' || path === '/roommates' || path.startsWith('/rooms')
    ? <Footer /> : null
}
